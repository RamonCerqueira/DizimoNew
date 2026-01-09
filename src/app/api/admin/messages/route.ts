import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { extractTokenFromHeader, verifyToken, hasRoleAtLeast } from '@/lib/auth'

export const dynamic = 'force-dynamic'

type CreateMessageBody = {
  subject?: unknown
  body?: unknown
  audienceType?: unknown
  audienceRole?: unknown
  recipientIds?: unknown
  scheduledAt?: unknown
  sendNow?: unknown
}

function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || null
  const real = request.headers.get('x-real-ip')
  if (real) return real.trim()
  return null
}

function parseRecipientIds(value: unknown): number[] {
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
    if (!hasRoleAtLeast(payload.role, 'admin')) {
      return NextResponse.json({ message: 'Acesso negado. Apenas administradores podem acessar.' }, { status: 403 })
    }

    const messages = await prisma.message.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        subject: true,
        body: true,
        audience: true,
        status: true,
        scheduledAt: true,
        sentAt: true,
        createdAt: true,
        updatedAt: true,
        createdById: true,
        notifications: { select: { id: true } },
      },
    })

    return NextResponse.json(
      messages.map((m) => ({ ...m, notificationCount: m.notifications.length, notifications: undefined })),
    )
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json({ message: 'Erro ao buscar mensagens' }, { status: 500 })
  }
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

    const body = (await request.json()) as CreateMessageBody

    const subject = typeof body?.subject === 'string' ? body.subject.trim() : ''
    const messageBody = typeof body?.body === 'string' ? body.body.trim() : ''
    const audienceType = typeof body?.audienceType === 'string' ? body.audienceType : ''
    const audienceRole = typeof body?.audienceRole === 'string' ? body.audienceRole : ''
    const recipientIds = parseRecipientIds(body?.recipientIds)
    const sendNow = body?.sendNow === true

    if (!subject || !messageBody) {
      return NextResponse.json({ message: 'Assunto e mensagem são obrigatórios' }, { status: 400 })
    }

    let audience: any = null
    if (audienceType === 'all') audience = { type: 'all' }
    if (audienceType === 'role') audience = { type: 'role', role: audienceRole || 'user' }
    if (audienceType === 'ids') audience = { type: 'ids', ids: recipientIds }

    if (!audience) return NextResponse.json({ message: 'Audiência inválida' }, { status: 400 })
    if (audience.type === 'ids' && (!Array.isArray(audience.ids) || audience.ids.length === 0)) {
      return NextResponse.json({ message: 'Informe destinatários' }, { status: 400 })
    }

    const now = new Date()
    const scheduledAtRaw = typeof body?.scheduledAt === 'string' ? body.scheduledAt : null
    const scheduledAt = scheduledAtRaw ? new Date(scheduledAtRaw) : null
    const isValidDate = scheduledAt instanceof Date && !Number.isNaN(scheduledAt.getTime())

    const finalScheduledAt = sendNow ? now : isValidDate ? scheduledAt : null
    const status = finalScheduledAt ? 'scheduled' : 'draft'

    const created = await prisma.message.create({
      data: {
        subject,
        body: messageBody,
        audience,
        status,
        scheduledAt: finalScheduledAt,
        createdById: payload.id,
      },
      select: {
        id: true,
        subject: true,
        body: true,
        audience: true,
        status: true,
        scheduledAt: true,
        sentAt: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await prisma.adminAuditLog.create({
      data: {
        adminId: payload.id,
        action: 'message.create',
        entity: 'Message',
        entityId: created.id,
        metadata: { status, audienceType: audience.type },
        ip: getClientIp(request),
        userAgent: request.headers.get('user-agent'),
      },
    })

    return NextResponse.json({ message: created }, { status: 201 })
  } catch (error) {
    console.error('Error creating message:', error)
    return NextResponse.json({ message: 'Erro ao criar mensagem' }, { status: 500 })
  }
}

