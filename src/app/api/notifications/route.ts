import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { extractTokenFromHeader, verifyToken } from '@/lib/auth'

type MarkReadBody = {
  ids?: unknown
}

function parseIds(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  return value
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 5000)
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)
    if (!token) return NextResponse.json({ message: 'Token não fornecido' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ message: 'Token inválido ou expirado' }, { status: 401 })
    if (payload.role !== 'user') return NextResponse.json({ message: 'Acesso negado' }, { status: 403 })

    const notifications = await prisma.notification.findMany({
      where: { userId: payload.id },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { id: true, title: true, body: true, createdAt: true, readAt: true, messageId: true },
    })

    const unreadCount = await prisma.notification.count({ where: { userId: payload.id, readAt: null } })

    return NextResponse.json({ unreadCount, notifications })
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return NextResponse.json({ message: 'Erro ao buscar avisos' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)
    if (!token) return NextResponse.json({ message: 'Token não fornecido' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ message: 'Token inválido ou expirado' }, { status: 401 })
    if (payload.role !== 'user') return NextResponse.json({ message: 'Acesso negado' }, { status: 403 })

    const body = (await request.json()) as MarkReadBody
    const ids = parseIds(body?.ids)
    const now = new Date()

    const where = ids.length
      ? { userId: payload.id, id: { in: ids } }
      : { userId: payload.id }

    const result = await prisma.notification.updateMany({
      where,
      data: { readAt: now },
    })

    return NextResponse.json({ updated: result.count })
  } catch (error) {
    console.error('Error marking notifications read:', error)
    return NextResponse.json({ message: 'Erro ao marcar avisos como lidos' }, { status: 500 })
  }
}

