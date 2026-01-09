import { describe, expect, it, vi } from 'vitest'

const verifyTokenMock = vi.fn(() => ({ id: 1, email: 'admin@test.com', role: 'admin' }))
const hashPasswordMock = vi.fn(async () => 'hashed')
const generateParcelsOnRegistrationMock = vi.fn(async () => undefined)

const userFindManyMock = vi.fn(async () => [
  {
    id: 1,
    name: 'Admin',
    email: 'admin@test.com',
    phone: null,
    role: 'admin',
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
])
const userFindUniqueMock = vi.fn(async () => null)
const userCreateMock = vi.fn(async () => ({
  id: 10,
  name: 'Novo',
  email: 'novo@test.com',
  phone: null,
  role: 'user',
  active: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}))
const adminAuditCreateMock = vi.fn(async () => ({ id: 1 }))

vi.mock('@/lib/auth', () => ({
  extractTokenFromHeader: () => 'token',
  verifyToken: verifyTokenMock,
  hashPassword: hashPasswordMock,
  hasRoleAtLeast: (currentRole: string) => currentRole === 'admin',
}))

vi.mock('@/lib/parcels', () => ({
  generateParcelsOnRegistration: generateParcelsOnRegistrationMock,
}))

vi.mock('@prisma/client', () => {
  class PrismaClient {
    user = {
      findMany: userFindManyMock,
      findUnique: userFindUniqueMock,
      create: userCreateMock,
    }
    adminAuditLog = {
      create: adminAuditCreateMock,
    }
  }
  return { PrismaClient }
})

describe('GET /api/admin/users', () => {
  it('returns 200 and list of users for admin', async () => {
    const { GET } = await import('./route')

    const response = await GET({ headers: { get: () => 'Bearer token' } } as any)
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(Array.isArray(data)).toBe(true)
  })

  it('returns 403 for conference', async () => {
    verifyTokenMock.mockReturnValueOnce({ id: 2, email: 'conf@test.com', role: 'conference' })
    const { GET } = await import('./route')

    const response = await GET({ headers: { get: () => 'Bearer token' } } as any)
    expect(response.status).toBe(403)
  })
})

describe('POST /api/admin/users', () => {
  it('creates dizimista user and generates parcels', async () => {
    const { POST } = await import('./route')

    const response = await POST({
      headers: { get: () => 'Bearer token' },
      json: async () => ({
        name: 'Novo',
        email: 'novo@test.com',
        password: '123456',
        role: 'user',
        active: true,
      }),
    } as any)

    expect(response.status).toBe(201)
    expect(hashPasswordMock).toHaveBeenCalled()
    expect(userCreateMock).toHaveBeenCalled()
    expect(generateParcelsOnRegistrationMock).toHaveBeenCalled()
    expect(adminAuditCreateMock).toHaveBeenCalled()
  })

  it('returns 400 when role is invalid', async () => {
    const { POST } = await import('./route')

    const response = await POST({
      headers: { get: () => 'Bearer token' },
      json: async () => ({
        name: 'X',
        email: 'x@test.com',
        password: '123',
        role: 'boss',
      }),
    } as any)

    expect(response.status).toBe(400)
  })
})
