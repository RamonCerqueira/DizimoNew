import { describe, expect, it, vi } from 'vitest'

const findManyMock = vi.fn(async () => [
  { id: 1, title: 'Aviso', body: 'Mensagem', createdAt: new Date().toISOString(), readAt: null, messageId: null },
])
const countMock = vi.fn(async () => 1)
const updateManyMock = vi.fn(async () => ({ count: 1 }))

const verifyTokenMock = vi.fn(() => ({ id: 10, email: 'u@test.com', role: 'user' }))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    notification: {
      findMany: findManyMock,
      count: countMock,
      updateMany: updateManyMock,
    },
  },
}))

vi.mock('@/lib/auth', () => ({
  extractTokenFromHeader: () => 'token',
  verifyToken: verifyTokenMock,
}))

describe('GET /api/notifications', () => {
  it('returns notifications for user', async () => {
    const { GET } = await import('./route')
    const response = await GET({ headers: { get: () => 'Bearer token' } } as any)
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.unreadCount).toBe(1)
    expect(Array.isArray(data.notifications)).toBe(true)
  })
})

describe('PATCH /api/notifications', () => {
  it('marks all as read when no ids provided', async () => {
    const { PATCH } = await import('./route')
    const response = await PATCH({
      headers: { get: () => 'Bearer token' },
      json: async () => ({}),
    } as any)
    expect(response.status).toBe(200)
    expect(updateManyMock).toHaveBeenCalled()
  })
})

