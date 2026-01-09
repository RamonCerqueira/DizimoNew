import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { extractTokenFromHeader, hashPassword, verifyToken, hasRoleAtLeast } from '@/lib/auth'

type UpdateUserBody = {
  name?: unknown
  email?: unknown
  phone?: unknown
  role?: unknown
  active?: unknown
  password?: unknown
}

function parseId(value: unknown): number | null {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}

function parseRole(value: unknown): 'user' | 'admin' | 'conference' | 'staff' | 'manager' | null {
  if (value === 'user' || value === 'admin' || value === 'conference' || value === 'staff' || value === 'manager') return value
  return null
}

function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || null
  const real = request.headers.get('x-real-ip')
  if (real) return real.trim()
  return null
}

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)
    if (!token) return NextResponse.json({ message: 'Token não fornecido' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ message: 'Token inválido ou expirado' }, { status: 401 })
    if (!hasRoleAtLeast(payload.role, 'admin')) {
      return NextResponse.json({ message: 'Acesso negado. Apenas administradores podem acessar.' }, { status: 403 })
    }

    const userId = parseId(context?.params?.id)
    if (!userId) return NextResponse.json({ message: 'ID inválido' }, { status: 400 })

    const body = (await request.json()) as UpdateUserBody
    const update: Record<string, any> = {}
    const changed: string[] = []

    const name = typeof body?.name === 'string' ? body.name.trim() : null
    if (name && name.length >= 2) {
      update.name = name
      changed.push('name')
    }

    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : null
    if (email) {
      const existing = await prisma.user.findFirst({ where: { email, id: { not: userId } }, select: { id: true } })
      if (existing) return NextResponse.json({ message: 'Email já cadastrado' }, { status: 400 })
      update.email = email
      changed.push('email')
    }

    const phone = typeof body?.phone === 'string' ? body.phone.trim() : null
    if (phone !== null) {
      update.phone = phone || null
      changed.push('phone')
    }

    const role = parseRole(body?.role)
    if (role) {
      update.role = role
      changed.push('role')
    }

    if (typeof body?.active === 'boolean') {
      update.active = body.active
      changed.push('active')
    }

    const password = typeof body?.password === 'string' ? body.password : null
    if (password) {
      if (password.length < 8) return NextResponse.json({ message: 'A senha deve ter pelo menos 8 caracteres' }, { status: 400 })
      update.password = await hashPassword(password)
      changed.push('password')
    }

    if (changed.length === 0) {
      return NextResponse.json({ message: 'Nenhuma alteração enviada' }, { status: 400 })
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: update,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        active: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    await prisma.adminAuditLog.create({
      data: {
        adminId: payload.id,
        action: changed.includes('password') ? 'user.update_with_password' : 'user.update',
        entity: 'User',
        entityId: userId,
        metadata: { changedFields: changed.filter((f) => f !== 'password') },
        ip: getClientIp(request),
        userAgent: request.headers.get('user-agent'),
      },
    })

    return NextResponse.json({ user: updated })
  } catch (error) {
    console.error('Error updating admin user:', error)
    return NextResponse.json({ message: 'Erro ao atualizar usuário' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get('authorization')
    const token = extractTokenFromHeader(authHeader)
    if (!token) return NextResponse.json({ message: 'Token não fornecido' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ message: 'Token inválido ou expirado' }, { status: 401 })
    if (!hasRoleAtLeast(payload.role, 'admin')) {
      return NextResponse.json({ message: 'Acesso negado. Apenas administradores podem acessar.' }, { status: 403 })
    }

    const userId = parseId(context?.params?.id)
    if (!userId) return NextResponse.json({ message: 'ID inválido' }, { status: 400 })

    if (userId === payload.id) {
      return NextResponse.json({ message: 'Não é permitido excluir o próprio usuário' }, { status: 400 })
    }

    await prisma.adminAuditLog.create({
      data: {
        adminId: payload.id,
        action: 'user.delete',
        entity: 'User',
        entityId: userId,
        ip: getClientIp(request),
        userAgent: request.headers.get('user-agent'),
      },
    })

    await prisma.user.delete({ where: { id: userId } })

    return NextResponse.json({ message: 'Usuário excluído com sucesso' })
  } catch (error) {
    console.error('Error deleting admin user:', error)
    return NextResponse.json({ message: 'Erro ao excluir usuário' }, { status: 500 })
  }
}

