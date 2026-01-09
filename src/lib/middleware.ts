import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractTokenFromHeader, JWTPayload } from './auth'

/**
 * Middleware genérico de autenticação
 */
export function withAuth(handler: (req: NextRequest, user: JWTPayload) => any) {
  return async (request: NextRequest) => {
    try {
      const authHeader = request.headers.get('authorization') // string | null

      const token = extractTokenFromHeader(authHeader) // agora sem erro!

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

      // injeta o usuário no request
      ;(request as any).user = payload

      return handler(request, payload)
    } catch (error) {
      console.error('Erro com middleware withAuth:', error)
      return NextResponse.json(
        { message: 'Erro interno na autenticação' },
        { status: 500 }
      )
    }
  }
}

/**
 * Middleware específico para administradores
 */
export function withAdminAuth(
  handler: (req: NextRequest, user: JWTPayload) => any
) {
  return withAuth(async (request: NextRequest, user: JWTPayload) => {
    if (user.role !== 'admin') {
      return NextResponse.json(
        { message: 'Acesso negado. Apenas administradores podem acessar.' },
        { status: 403 }
      )
    }

    return handler(request, user)
  })
}
