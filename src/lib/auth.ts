// @ts-ignore
import jwt from 'jsonwebtoken'
// @ts-ignore
import bcryptjs from 'bcryptjs'

function getJwtSecret(): string {
  const secret = typeof process.env.JWT_SECRET === 'string' ? process.env.JWT_SECRET.trim() : ''
  if (secret) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET não configurado')
  }
  return 'dev-jwt-secret'
}

/**
 * Interface para o payload do JWT
 */
export interface JWTPayload {
  id: number
  email: string
  role: string
}

export type AppRole = 'user' | 'staff' | 'manager' | 'conference' | 'admin'

export function hasRoleAtLeast(currentRole: string, requiredRole: AppRole): boolean {
  const rank: Record<AppRole, number> = {
    user: 0,
    staff: 1,
    manager: 2,
    conference: 2,
    admin: 3,
  }
  const current = (Object.prototype.hasOwnProperty.call(rank, currentRole) ? (currentRole as AppRole) : null)
  if (!current) return false
  return rank[current] >= rank[requiredRole]
}

/**
 * Gera um token JWT
 */
export function generateToken(payload: JWTPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' })
}

/**
 * Verifica e decodifica um token JWT
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret()) as JWTPayload
    return decoded
  } catch (error) {
    return null
  }
}

/**
 * Gera um hash de senha
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcryptjs.genSalt(10)
  return bcryptjs.hash(password, salt)
}

/**
 * Compara uma senha com seu hash
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcryptjs.compare(password, hash)
}

/**
 * Extrai o token do header Authorization
 */
export function extractTokenFromHeader(authHeader?: string | null): string | null {
  if (!authHeader) return null
  const parts = authHeader.split(' ')
  if (parts.length === 2 && parts[0] === 'Bearer') {
    return parts[1]
  }
  return null
}
