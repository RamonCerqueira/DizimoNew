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

    const parcels = await prisma.parcel.findMany({
      where: { userId: payload.id },
      orderBy: [{ year: 'desc' }, { month: 'asc' }],
    })

    const formattedParcels = parcels.map((parcel) => ({
      ...parcel,
      amountFormatted: formatCurrency(parcel.amount),
      monthName: getMonthName(parcel.month),
    }))

    return NextResponse.json(formattedParcels)
  } catch (error) {
    console.error('Error fetching parcels:', error)
    return NextResponse.json(
      { message: 'Erro ao buscar parcelas' },
      { status: 500 }
    )
  }
}
