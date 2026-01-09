import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { hashPassword } from '@/lib/auth'

type PasswordResetConfirmBody = {
  token?: unknown
  newPassword?: unknown
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex')
}

function parsePassword(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as PasswordResetConfirmBody
    const token = typeof body?.token === 'string' ? body.token.trim() : ''
    const newPassword = parsePassword(body?.newPassword)

    if (!token || !newPassword) {
      return NextResponse.json({ message: 'Token e nova senha são obrigatórios' }, { status: 400 })
    }

    if (newPassword.length < 8) {
      return NextResponse.json({ message: 'A senha deve ter pelo menos 8 caracteres' }, { status: 400 })
    }

    const tokenHash = sha256Hex(token)
    const now = new Date()

    const reset = await prisma.passwordResetRequest.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: now },
      },
      select: { id: true, userId: true },
    })

    if (!reset) {
      return NextResponse.json({ message: 'Token inválido ou expirado' }, { status: 400 })
    }

    const hashed = await hashPassword(newPassword)

    await prisma.$transaction([
      prisma.user.update({
        where: { id: reset.userId },
        data: { password: hashed },
      }),
      prisma.passwordResetRequest.update({
        where: { id: reset.id },
        data: { usedAt: now },
      }),
      prisma.passwordResetRequest.updateMany({
        where: {
          userId: reset.userId,
          usedAt: null,
          expiresAt: { gt: now },
          id: { not: reset.id },
        },
        data: { usedAt: now },
      }),
    ])

    return NextResponse.json({ message: 'Senha redefinida com sucesso' })
  } catch (error) {
    console.error('[PasswordReset] Confirm error:', error)
    return NextResponse.json({ message: 'Erro ao redefinir senha' }, { status: 500 })
  }
}

