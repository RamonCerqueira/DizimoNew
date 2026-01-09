import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient, PaymentMethod } from '@prisma/client'
import jsPDF from 'jspdf'
import 'jspdf-autotable'

import { verifyToken, extractTokenFromHeader } from '@/lib/auth'
import { formatCurrency, getMonthName } from '@/lib/parcels'
import {
  formatPaymentMethodPtBR,
  parseOptionalDate,
  parsePositiveInt,
} from '@/lib/financial'

export const dynamic = 'force-dynamic'

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    /* ============================
       AUTENTICAÇÃO
    ============================ */
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)

    if (!token) {
      return NextResponse.json({ message: 'Token não fornecido' }, { status: 401 })
    }

    const payload = verifyToken(token)

    if (!payload) {
      return NextResponse.json({ message: 'Token inválido ou expirado' }, { status: 401 })
    }

    if (payload.role !== 'admin' && payload.role !== 'conference') {
      return NextResponse.json(
        { message: 'Acesso negado. Apenas administradores ou conferência podem acessar.' },
        { status: 403 },
      )
    }

    /* ============================
       PARÂMETROS
    ============================ */
    const body = await request.json()

    const type = typeof body?.type === 'string' ? body.type : ''
    const startDate = parseOptionalDate(body?.startDate)
    const endDate = parseOptionalDate(body?.endDate)
    const userId = parsePositiveInt(body?.userId)
    const month = parsePositiveInt(body?.month)
    const year = parsePositiveInt(body?.year)

    const validTypes = ['period', 'user', 'monthly', 'annual', 'comparison']
    if (!validTypes.includes(type)) {
      return NextResponse.json({ message: 'Tipo de relatório inválido' }, { status: 400 })
    }

    const now = new Date()
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()
    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1
    const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear

    /* ============================
       FILTRO
    ============================ */
    const where: any = {}

    if (type === 'user') {
      if (!userId) {
        return NextResponse.json({ message: 'userId é obrigatório' }, { status: 400 })
      }
      where.userId = userId
    }

    if (type === 'monthly') {
      where.month = month ?? currentMonth
      where.year = year ?? currentYear
    }

    if (type === 'annual') {
      where.year = year ?? currentYear
    }

    if (type === 'period') {
      const resolvedStartDate = startDate ?? new Date(currentYear, currentMonth - 1, 1)
      const resolvedEndDate = endDate ?? now

      where.status = 'paid'
      where.OR = [
        { paidAt: { gte: resolvedStartDate, lte: resolvedEndDate } },
        { payment: { paidAt: { gte: resolvedStartDate, lte: resolvedEndDate } } },
      ]
    }

    /* ============================
       QUERY (SELECT EXPLÍCITO)
       >>> AQUI ESTÁ A CORREÇÃO <<<
    ============================ */
    const parcelSelect = {
      id: true,
      userId: true,
      month: true,
      year: true,
      amount: true,
      status: true,
      paidAt: true,
      paymentMethod: true, // ← GARANTE O CAMPO NO TIPO
      createdAt: true,
      updatedAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      payment: {
        select: {
          method: true,
        },
      },
    }

    const baseParcels = await prisma.parcel.findMany({
      where,
      select: parcelSelect,
      orderBy: [{ year: 'desc' }, { month: 'asc' }],
    })

    const comparisonParcels =
      type === 'comparison'
        ? await prisma.parcel.findMany({
            where: {
              OR: [
                { month: currentMonth, year: currentYear },
                { month: prevMonth, year: prevYear },
              ],
            },
            select: parcelSelect,
            orderBy: [{ year: 'desc' }, { month: 'asc' }],
          })
        : []

    const parcels = type === 'comparison' ? comparisonParcels : baseParcels

    /* ============================
       AUDITORIA
    ============================ */
    await prisma.financialAuditLog.create({
      data: {
        action: 'REPORT_GENERATED',
        adminId: payload.id,
        metadata: {
          type,
          startDate: startDate?.toISOString() ?? null,
          endDate: endDate?.toISOString() ?? null,
          userId,
          month,
          year,
        },
      },
    })

    /* ============================
       PDF
    ============================ */
    const doc = new jsPDF()
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    // Header
    doc.setFillColor(0, 61, 122)
    doc.rect(0, 0, pageWidth, 30, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(20)
    doc.text('Pastoral do Dízimo', 15, 20)
    doc.setFontSize(10)
    doc.text('Igreja Católica Nossa Senhora da Piedade', 15, 27)

    // Título
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(16)

    const reportTitleMap: Record<string, string> = {
      period: `Relatório por Período`,
      user: `Relatório do Dizimista #${userId}`,
      monthly: `Relatório Mensal - ${month ?? currentMonth}/${year ?? currentYear}`,
      annual: `Relatório Anual - ${year ?? currentYear}`,
      comparison: 'Relatório Comparativo - Mês Atual vs Mês Anterior',
    }

    doc.text(reportTitleMap[type], 15, 45)

    doc.setFontSize(10)
    doc.setTextColor(100, 100, 100)
    doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 15, 55)

    /* ============================
       TABELA
    ============================ */
    const tableHead = ['Competência', 'Dizimista', 'Valor', 'Status', 'Forma']

    const tableBody = parcels.map((p) => {
      const competence = `${getMonthName(p.month)}/${p.year}`
      const statusLabel = p.status === 'paid' ? 'Pago' : 'Pendente'

      // Fonte única e segura da forma de pagamento
      const method: PaymentMethod =
        p.paymentMethod ?? p.payment?.method ?? PaymentMethod.PIX

      return [
        competence,
        p.user.name,
        formatCurrency(p.amount),
        statusLabel,
        formatPaymentMethodPtBR(method),
      ]
    })

    // @ts-ignore
    doc.autoTable({
      head: [tableHead],
      body: tableBody,
      startY: 65,
      margin: { left: 15, right: 15 },
    })

    /* ============================
       RESUMO
    ============================ */
    const finalY = (doc as any).lastAutoTable.finalY || 150

    const totalPaid = parcels
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + p.amount, 0)

    const totalPending = parcels
      .filter((p) => p.status === 'pending')
      .reduce((sum, p) => sum + p.amount, 0)

    const totalByMethod = parcels
      .filter((p) => p.status === 'paid')
      .reduce((acc, p) => {
        const method =
          p.paymentMethod ?? p.payment?.method ?? PaymentMethod.PIX
        acc[method] = (acc[method] ?? 0) + p.amount
        return acc
      }, {} as Record<PaymentMethod, number>)

    doc.setFontSize(10)
    doc.text(`Total de Parcelas: ${parcels.length}`, 15, finalY + 30)
    doc.text(`Total Pago: ${formatCurrency(totalPaid)}`, 15, finalY + 40)
    doc.text(`Total Pendente: ${formatCurrency(totalPending)}`, 15, finalY + 50)

    Object.entries(totalByMethod).forEach(([method, amount], idx) => {
      doc.text(
        `${formatPaymentMethodPtBR(method as PaymentMethod)}: ${formatCurrency(amount)}`,
        15,
        finalY + 60 + idx * 10,
      )
    })

    // Footer
    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.text(
      `© ${new Date().getFullYear()} Igreja Católica Nossa Senhora da Piedade`,
      15,
      pageHeight - 10,
    )

    const pdfBuffer = Buffer.from(doc.output('arraybuffer'))

    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="relatorio-${type}-${Date.now()}.pdf"`,
      },
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ message: 'Erro ao gerar relatório' }, { status: 500 })
  }
}
