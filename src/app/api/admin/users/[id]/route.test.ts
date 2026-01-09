import { describe, expect, it, vi } from 'vitest'

const userUpdateMock = vi.fn(async () => ({
  id: 3,
  name: 'X',
  email: 'x@test.com',
  phone: null,
  role: 'user',
  active: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}))
const userDeleteMock = vi.fn(async () => ({ id: 3 }))
const userFindFirstMock = vi.fn(async () => null)
const adminAuditCreateMock = vi.fn(async () => ({ id: 1 }))

const hashPasswordMock = vi.fn(async () => 'hashed')
const verifyTokenMock = vi.fn(() => ({ id: 1, email: 'admin@test.com', role: 'admin' }))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      update: userUpdateMock,
      delete: userDeleteMock,
      findFirst: userFindFirstMock,
    },
    adminAuditLog: { create: adminAuditCreateMock },
  },
}))

vi.mock('@/lib/auth', () => ({
  extractTokenFromHeader: () => 'token',
  verifyToken: verifyTokenMock,
  hashPassword: hashPasswordMock,
  hasRoleAtLeast: () => true,
}))

describe('PATCH /api/admin/users/[id]', () => {
  it('allows admin to reset password', async () => {
    const { PATCH } = await import('./route')
    const response = await PATCH(
      {
        headers: { get: () => 'Bearer token' },
        json: async () => ({ password: 'novaSenha123' }),
      } as any,
      { params: { id: '3' } },
    )
    expect(response.status).toBe(200)
    expect(hashPasswordMock).toHaveBeenCalled()
    expect(userUpdateMock).toHaveBeenCalled()
    expect(adminAuditCreateMock).toHaveBeenCalled()
  })
})

describe('DELETE /api/admin/users/[id]', () => {
  it('prevents deleting self', async () => {
    const { DELETE } = await import('./route')
    const response = await DELETE({ headers: { get: () => 'Bearer token' } } as any, { params: { id: '1' } })
    expect(response.status).toBe(400)
  })
})

