import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { comparePassword, generateToken } from '@/lib/auth'

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body

    if (!email || !password) {
      console.warn('[Auth] Login missing credentials')
      return NextResponse.json(
        { message: 'Email e senha são obrigatórios' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      console.warn('[Auth] Login failed: user not found', { email })
      return NextResponse.json(
        { message: 'Email ou senha inválidos' },
        { status: 401 }
      )
    }

    if (!user.active) {
      console.warn('[Auth] Login failed: inactive user', { userId: user.id, email: user.email })
      return NextResponse.json(
        { message: 'Usuário inativo' },
        { status: 403 }
      )
    }

    const passwordMatch = await comparePassword(password, user.password)

    if (!passwordMatch) {
      console.warn('[Auth] Login failed: wrong password', { userId: user.id, email: user.email })
      return NextResponse.json(
        { message: 'Email ou senha inválidos' },
        { status: 401 }
      )
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    })

    console.info('[Auth] Login success', { userId: user.id, role: user.role })
    return NextResponse.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { message: 'Erro ao fazer login' },
      { status: 500 }
    )
  }
}
