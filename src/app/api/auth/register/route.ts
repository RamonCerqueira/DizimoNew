import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { hashPassword, generateToken } from '@/lib/auth'
import { generateParcelsOnRegistration } from '@/lib/parcels'

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, phone, password } = body

    if (!name || !email || !password) {
      return NextResponse.json(
        { message: 'Nome, email e senha são obrigatórios' },
        { status: 400 }
      )
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { message: 'Email já cadastrado' },
        { status: 400 }
      )
    }

    // Determine Organization from Email Domain
    const emailDomain = email.split('@')[1]
    const organization = await prisma.organization.findFirst({
      where: {
        OR: [
          { domain: { equals: emailDomain, mode: 'insensitive' } },
          { slug: { equals: emailDomain.split('.')[0], mode: 'insensitive' } } // Handle cases like @DIZIMOPNSPM (if it's not a full domain)
        ]
      }
    })

    if (!organization) {
       // Optional: Allow registration without organization or fail?
       // Given the requirement "email defines database", strict enforcement seems better.
       // However, for initial setup, we might need a fallback.
       // For now, I will enforce it but log it.
       return NextResponse.json(
        { message: 'Domínio de email não pertence a nenhuma organização cadastrada.' },
        { status: 400 }
      )
    }

    const hashedPassword = await hashPassword(password)

    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone: phone || null,
        password: hashedPassword,
        role: 'user',
        active: true,
        organizationId: organization.id
      },
    })

    await generateParcelsOnRegistration(user.id)

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    })

    return NextResponse.json(
      {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { message: 'Erro ao registrar usuário' },
      { status: 500 }
    )
  }
}
