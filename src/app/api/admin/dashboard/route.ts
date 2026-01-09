import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { extractTokenFromHeader, verifyToken } from '@/lib/auth'

export const dynamic = 'force-dynamic'

type MonthRange = { startYear: number; startMonth: number; endYear: number; endMonth: number }

function parseMonth(value: string | null): { year: number; month: number } | null {
  if (!value) return null
  const trimmed = value.trim()
  const match = /^(\d{4})-(\d{2})$/.exec(trimmed)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return null
  if (!Number.isInteger(month) || month < 1 || month > 12) return null
  return { year, month }
}

function getDefaultRange(): MonthRange {
  const now = new Date()
  const endYear = now.getFullYear()
  const endMonth = now.getMonth() + 1
  const startDate = new Date(endYear, endMonth - 1, 1)
  startDate.setMonth(startDate.getMonth() - 5)
  const startYear = startDate.getFullYear()
  const startMonth = startDate.getMonth() + 1
  return { startYear, startMonth, endYear, endMonth }
}

function normalizeRange(rawStart: { year: number; month: number } | null, rawEnd: { year: number; month: number } | null): MonthRange {
  const fallback = getDefaultRange()
  const start = rawStart ?? { year: fallback.startYear, month: fallback.startMonth }
  const end = rawEnd ?? { year: fallback.endYear, month: fallback.endMonth }

  const startKey = start.year * 12 + start.month
  const endKey = end.year * 12 + end.month
  if (startKey <= endKey) return { startYear: start.year, startMonth: start.month, endYear: end.year, endMonth: end.month }
  return { startYear: end.year, startMonth: end.month, endYear: start.year, endMonth: start.month }
}

function monthRangeWhere(range: MonthRange) {
  const { startYear, startMonth, endYear, endMonth } = range
  return {
    AND: [
      {
        OR: [
          { year: { gt: startYear } },
          { AND: [{ year: startYear }, { month: { gte: startMonth } }] },
        ],
      },
      {
        OR: [
          { year: { lt: endYear } },
          { AND: [{ year: endYear }, { month: { lte: endMonth } }] },
        ],
      },
    ],
  } as const
}

function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || null
  const real = request.headers.get('x-real-ip')
  if (real) return real.trim()
  return null
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)
    if (!token) return NextResponse.json({ message: 'Token não fornecido' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ message: 'Token inválido ou expirado' }, { status: 401 })
    if (payload.role !== 'admin' && payload.role !== 'conference') {
      return NextResponse.json({ message: 'Acesso negado' }, { status: 403 })
    }

    const url = new URL(request.url)
    const startParam = parseMonth(url.searchParams.get('start'))
    const endParam = parseMonth(url.searchParams.get('end'))
    const range = normalizeRange(startParam, endParam)

    const statusParam = url.searchParams.get('status')
    const methodParam = url.searchParams.get('method')
    const status = statusParam === 'paid' || statusParam === 'pending' ? statusParam : 'all'
    const method = methodParam === 'PIX' || methodParam === 'CASH' || methodParam === 'CARD' ? methodParam : 'all'

    const baseWhere: any = monthRangeWhere(range)
    if (status !== 'all') baseWhere.status = status
    if (method !== 'all') baseWhere.paymentMethod = method

    const [dizimistasAtivos, totalsByStatus, monthlyPaid, methodsPaid, recentPaid] = await Promise.all([
      prisma.user.count({ where: { role: 'user', active: true } }),
      prisma.parcel.groupBy({
        by: ['status'],
        where: monthRangeWhere(range),
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.parcel.groupBy({
        by: ['year', 'month'],
        where: {
          ...monthRangeWhere(range),
          status: 'paid',
          ...(method !== 'all' ? { paymentMethod: method } : {}),
        },
        _sum: { amount: true },
        orderBy: [{ year: 'asc' }, { month: 'asc' }],
      }),
      prisma.parcel.groupBy({
        by: ['paymentMethod'],
        where: {
          ...monthRangeWhere(range),
          status: 'paid',
        },
        _sum: { amount: true },
      }),
      prisma.parcel.findMany({
        where: {
          ...monthRangeWhere(range),
          status: 'paid',
          ...(method !== 'all' ? { paymentMethod: method } : {}),
        },
        orderBy: [{ paidAt: 'desc' }],
        take: 10,
        select: {
          id: true,
          month: true,
          year: true,
          amount: true,
          status: true,
          paidAt: true,
          paymentMethod: true,
          user: { select: { name: true, email: true } },
        },
      }),
    ])

    const pendingStatus = totalsByStatus.find((s) => s.status === 'pending')
    const paidStatus = totalsByStatus.find((s) => s.status === 'paid')

    const totalPending = pendingStatus?._sum.amount ?? 0
    const totalPaid = paidStatus?._sum.amount ?? 0
    const pendingCount = pendingStatus?._count._all ?? 0
    const paidCount = paidStatus?._count._all ?? 0
    const totalCount = pendingCount + paidCount
    const paymentRate = totalCount > 0 ? Math.round((paidCount / totalCount) * 100) : 0

    const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long' })
    const monthlyRevenue = monthlyPaid.map((m) => {
      const monthName = monthFormatter.format(new Date(m.year, m.month - 1, 1))
      const label = `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} ${m.year}`
      return { label, value: m._sum.amount ?? 0, year: m.year, month: m.month }
    })

    const methodOrder = ['PIX', 'CASH', 'CARD']
    const paymentMethods = methodOrder.map((pm) => {
      const row = methodsPaid.find((r) => r.paymentMethod === pm) as any
      return { label: pm, value: row?._sum?.amount ?? 0 }
    })

    const response = {
      range,
      filters: { status, method },
      stats: {
        totalRecebido: totalPaid,
        totalPendente: totalPending,
        totalDizimistas: dizimistasAtivos,
        percentualPagamento: paymentRate,
        paidCount,
        pendingCount,
      },
      charts: {
        arrecadacaoMensal: monthlyRevenue,
        metodosPagamento: paymentMethods,
        statusValores: { paid: totalPaid, pending: totalPending },
      },
      recent: recentPaid.map((p) => ({
        id: p.id,
        paidAt: p.paidAt ? p.paidAt.toISOString() : null,
        userName: p.user.name,
        userEmail: p.user.email,
        month: p.month,
        year: p.year,
        amount: p.amount,
        paymentMethod: p.paymentMethod ?? null,
        status: p.status,
      })),
      updatedAt: new Date().toISOString(),
      meta: {
        ip: getClientIp(request),
      },
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error fetching dashboard metrics:', error)
    return NextResponse.json({ message: 'Erro ao buscar métricas do dashboard' }, { status: 500 })
  }
}

