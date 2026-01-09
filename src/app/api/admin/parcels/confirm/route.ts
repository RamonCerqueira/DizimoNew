import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { verifyToken, extractTokenFromHeader } from '@/lib/auth'
import { parseOptionalDate, parsePaymentMethod, parsePositiveInt } from '@/lib/financial'
import { registerParcelPayment } from '@/server/payments'

export const dynamic = 'force-dynamic'

const prisma = new PrismaClient()

export async function PATCH(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader ?? undefined)

    if (!token) {
      return NextResponse.json(
        { message: 'Token não fornecido' },
        { status: 401 }
      )
    }

    const payload = verifyToken(token)

    if (!payload) {
      return NextResponse.json(
        { message: 'Token inválido ou expirado' },
        { status: 401 }
      )
    }

    if (payload.role !== 'admin') {
      return NextResponse.json(
        { message: 'Acesso negado. Apenas administradores podem acessar.' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const parcelId = parsePositiveInt(body?.parcelId)
    const paymentMethod = parsePaymentMethod(body?.paymentMethod)
    const paidAt = parseOptionalDate(body?.paidAt) ?? new Date()
    const notes = typeof body?.notes === 'string' && body.notes.trim().length > 0 ? body.notes.trim() : null

    if (!parcelId) {
      return NextResponse.json(
        { message: 'ID da parcela é obrigatório' },
        { status: 400 }
      )
    }

    if (!paymentMethod) {
      return NextResponse.json(
        { message: 'Forma de pagamento inválida' },
        { status: 400 }
      )
    }

    const result = await registerParcelPayment(prisma, {
      adminId: payload.id,
      parcelId,
      method: paymentMethod,
      paidAt,
      notes,
    })

    if (!result.ok) {
      return NextResponse.json(
        { message: result.message },
        { status: result.status }
      )
    }

    return NextResponse.json({
      message: 'Pagamento confirmado com sucesso',
      parcel: result.updatedParcel,
      payment: result.payment,
    })
  } catch (error) {
    console.error('Error confirming payment:', error)
    return NextResponse.json(
      { message: 'Erro ao confirmar pagamento' },
      { status: 500 }
    )
  }
}
