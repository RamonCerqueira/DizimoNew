import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { extractTokenFromHeader, hashPassword, verifyToken, hasRoleAtLeast } from '@/lib/auth'
import { generateParcelsOnRegistration } from '@/lib/parcels'

export const dynamic = 'force-dynamic'

const prisma = new PrismaClient()

type CreateUserBody = {
  name?: unknown
  email?: unknown
  phone?: unknown
  password?: unknown
  role?: unknown
  active?: unknown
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

    const users = await prisma.user.findMany({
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
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(users)
  } catch (error) {
    console.error('Error fetching admin users:', error)
    return NextResponse.json({ message: 'Erro ao buscar usuários' }, { status: 500 })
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

    const body = (await request.json()) as CreateUserBody

    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    let email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const phone = typeof body?.phone === 'string' ? body.phone.trim() : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    const role = parseRole(body?.role)
    const active = typeof body?.active === 'boolean' ? body.active : true

    if (!name || !password || !role) {
      return NextResponse.json({ message: 'Nome, senha e role são obrigatórios' }, { status: 400 })
    }

    // Fetch Admin's Organization
    const adminUser = await prisma.user.findUnique({
        where: { id: payload.id },
        include: { organization: true }
    });

    if (!adminUser || !adminUser.organizationId) {
         return NextResponse.json({ message: 'Administrador não pertence a nenhuma organização.' }, { status: 403 });
    }

    if (!email) {
        // Generate Email: name.lastname@domain
        const cleanName = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, '.');
        const domain = adminUser.organization?.domain || `${adminUser.organization?.slug}.com`;
        email = `${cleanName}@${domain}`;
    }

    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) return NextResponse.json({ message: `Email já cadastrado: ${email}` }, { status: 400 })

    const hashedPassword = await hashPassword(password)

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone: phone || null,
        password: hashedPassword,
        role,
        active,
        organizationId: adminUser.organizationId
      },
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

    if (role === 'user') {
      await generateParcelsOnRegistration(user.id)
    }

    await prisma.adminAuditLog.create({
      data: {
        adminId: payload.id,
        action: 'user.create',
        entity: 'User',
        entityId: user.id,
        metadata: { role, active },
        ip: getClientIp(request),
        userAgent: request.headers.get('user-agent'),
      },
    })

    return NextResponse.json({ user }, { status: 201 })
  } catch (error) {
    console.error('Error creating admin user:', error)
    return NextResponse.json({ message: 'Erro ao criar usuário' }, { status: 500 })
  }
}
