import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { sendPasswordResetEmail } from '@/lib/email'

type PasswordResetRequestBody = {
  email?: unknown
  name?: unknown
  phone?: unknown
}

function normalizeEmail(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

function normalizeName(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function normalizePhone(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.replace(/\D/g, '')
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex')
}

function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || null
  const real = request.headers.get('x-real-ip')
  if (real) return real.trim()
  return null
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as PasswordResetRequestBody
    const email = normalizeEmail(body?.email)
    const name = normalizeName(body?.name)
    const phone = normalizePhone(body?.phone)

    if (!email || !name || !phone) {
      return NextResponse.json({ message: 'Email, nome completo e telefone são obrigatórios' }, { status: 400 })
    }

    const now = new Date()
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, phone: true, role: true, active: true },
    })

    if (user && user.active && user.role === 'user') {
      const dbName = normalizeName(user.name)
      const dbPhone = normalizePhone(user.phone ?? '')
      const matches = dbName === name && dbPhone === phone

      if (matches) {
        const since = new Date(now.getTime() - 60 * 60 * 1000)
        const recentCount = await prisma.passwordResetRequest.count({
          where: { userId: user.id, requestedAt: { gte: since } },
        })

        if (recentCount < 5) {
          const rawToken = crypto.randomBytes(32).toString('hex')
          const tokenHash = sha256Hex(rawToken)
          const expiresAt = new Date(now.getTime() + 30 * 60 * 1000)

          await prisma.passwordResetRequest.create({
            data: {
              userId: user.id,
              tokenHash,
              expiresAt,
              requestIp: getClientIp(request),
              userAgent: request.headers.get('user-agent'),
            },
          })

          const baseUrl =
            (typeof process.env.NEXT_PUBLIC_APP_URL === 'string' && process.env.NEXT_PUBLIC_APP_URL.trim()) ||
            'http://localhost:3000'
          const resetUrl = `${baseUrl.replace(/\/+$/, '')}/reset?token=${rawToken}`

          await sendPasswordResetEmail(user.email, user.name, resetUrl)
        }
      }
    }

    return NextResponse.json({
      message: 'Se os dados estiverem corretos, você receberá um link de redefinição no email.',
    })
  } catch (error) {
    console.error('[PasswordReset] Request error:', error)
    return NextResponse.json({ message: 'Erro ao solicitar redefinição de senha' }, { status: 500 })
  }
}
