import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { extractTokenFromHeader, verifyToken, hasRoleAtLeast } from '@/lib/auth'

export const dynamic = 'force-dynamic'

function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || null
  const real = request.headers.get('x-real-ip')
  if (real) return real.trim()
  return null
}

async function getRecipients(audience: any): Promise<{ id: number; name: string }[]> {
  if (!audience || typeof audience !== 'object') return []
  const type = (audience as any).type

  if (type === 'all') {
    return prisma.user.findMany({
      where: { active: true, role: 'user' },
      select: { id: true, name: true },
      take: 20000,
    })
  }

  if (type === 'role') {
    const role = typeof (audience as any).role === 'string' ? (audience as any).role : 'user'
    return prisma.user.findMany({
      where: { active: true, role },
      select: { id: true, name: true },
      take: 20000,
    })
  }

  if (type === 'ids') {
    const ids = Array.isArray((audience as any).ids) ? (audience as any).ids : []
    const parsed = ids
      .map((v: any) => Number(v))
      .filter((n: number) => Number.isInteger(n) && n > 0)
      .slice(0, 20000)
    if (parsed.length === 0) return []
    return prisma.user.findMany({
      where: { id: { in: parsed }, active: true },
      select: { id: true, name: true },
    })
  }

  return []
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)
    if (!token) return NextResponse.json({ message: 'Token não fornecido' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ message: 'Token inválido ou expirado' }, { status: 401 })
    if (!hasRoleAtLeast(payload.role, 'admin')) {
      return NextResponse.json({ message: 'Acesso negado. Apenas administradores podem acessar.' }, { status: 403 })
    }

    const now = new Date()
    const pending = await prisma.message.findMany({
      where: { status: 'scheduled', sentAt: null, scheduledAt: { lte: now } },
      orderBy: { scheduledAt: 'asc' },
      take: 10,
      select: { id: true, subject: true, body: true, audience: true },
    })

    let dispatchedMessages = 0
    let createdNotifications = 0

    for (const msg of pending) {
      const recipients = await getRecipients(msg.audience)
      if (recipients.length === 0) {
        await prisma.message.update({
          where: { id: msg.id },
          data: { status: 'sent', sentAt: now },
        })
        dispatchedMessages += 1
        continue
      }

      const notificationData = recipients.map((u) => ({
        userId: u.id,
        messageId: msg.id,
        title: msg.subject,
        body: msg.body,
      }))

      await prisma.$transaction([
        prisma.notification.createMany({ data: notificationData, skipDuplicates: false }),
        prisma.message.update({
          where: { id: msg.id },
          data: { status: 'sent', sentAt: now },
        }),
        prisma.adminAuditLog.create({
          data: {
            adminId: payload.id,
            action: 'message.dispatch',
            entity: 'Message',
            entityId: msg.id,
            metadata: { recipients: recipients.length },
            ip: getClientIp(request),
            userAgent: request.headers.get('user-agent'),
          },
        }),
      ])

      dispatchedMessages += 1
      createdNotifications += recipients.length
    }

    return NextResponse.json({ dispatchedMessages, createdNotifications })
  } catch (error) {
    console.error('Error dispatching messages:', error)
    return NextResponse.json({ message: 'Erro ao despachar mensagens' }, { status: 500 })
  }
}

