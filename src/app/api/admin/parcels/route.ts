import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { verifyToken, extractTokenFromHeader } from '@/lib/auth'
import { formatCurrency, getMonthName } from '@/lib/parcels'

export const dynamic = 'force-dynamic'

const prisma = new PrismaClient()

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)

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

    if (payload.role !== 'admin' && payload.role !== 'conference') {
      return NextResponse.json(
        { message: 'Acesso negado. Apenas administradores ou conferência podem acessar.' },
        { status: 403 }
      )
    }

    const parcels = await prisma.parcel.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        payment: true,
      },
      orderBy: [{ year: 'desc' }, { month: 'asc' }],
    })

    const formattedParcels = parcels.map((parcel) => ({
      id: parcel.id,
      userId: parcel.userId,
      month: parcel.month,
      monthName: getMonthName(parcel.month),
      year: parcel.year,
      amount: parcel.amount,
      amountFormatted: formatCurrency(parcel.amount),
      status: parcel.status,
      paidAt: parcel.paidAt ?? parcel.payment?.paidAt ?? null,
      paymentMethod: parcel.paymentMethod ?? parcel.payment?.method ?? null,
      createdAt: parcel.createdAt,
      updatedAt: parcel.updatedAt,
      user: parcel.user,
    }))

    return NextResponse.json(formattedParcels)
  } catch (error) {
    console.error('Error fetching admin parcels:', error)
    return NextResponse.json(
      { message: 'Erro ao buscar parcelas' },
      { status: 500 }
    )
  }
}
