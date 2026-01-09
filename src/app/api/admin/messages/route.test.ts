import { describe, expect, it, vi } from 'vitest'

const messageFindManyMock = vi.fn(async () => [
  {
    id: 1,
    subject: 'Teste',
    body: 'Olá',
    audience: { type: 'all' },
    status: 'scheduled',
    scheduledAt: new Date().toISOString(),
    sentAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdById: 1,
    notifications: [{ id: 1 }, { id: 2 }],
  },
])

const messageCreateMock = vi.fn(async () => ({
  id: 2,
  subject: 'Novo',
  body: 'Msg',
  audience: { type: 'all' },
  status: 'scheduled',
  scheduledAt: new Date().toISOString(),
  sentAt: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}))

const adminAuditCreateMock = vi.fn(async () => ({ id: 1 }))

const verifyTokenMock = vi.fn(() => ({ id: 1, email: 'admin@test.com', role: 'admin' }))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    message: { findMany: messageFindManyMock, create: messageCreateMock },
    adminAuditLog: { create: adminAuditCreateMock },
  },
}))

vi.mock('@/lib/auth', () => ({
  extractTokenFromHeader: () => 'token',
  verifyToken: verifyTokenMock,
  hasRoleAtLeast: () => true,
}))

describe('GET /api/admin/messages', () => {
  it('lists recent messages', async () => {
    const { GET } = await import('./route')
    const response = await GET({ headers: { get: () => 'Bearer token' } } as any)
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(Array.isArray(data)).toBe(true)
    expect(data[0].notificationCount).toBe(2)
  })
})

describe('POST /api/admin/messages', () => {
  it('creates a scheduled message', async () => {
    const { POST } = await import('./route')
    const response = await POST({
      headers: { get: () => 'Bearer token' },
      json: async () => ({
        subject: 'Novo',
        body: 'Msg',
        audienceType: 'all',
        sendNow: true,
      }),
    } as any)

    expect(response.status).toBe(201)
    expect(messageCreateMock).toHaveBeenCalled()
    expect(adminAuditCreateMock).toHaveBeenCalled()
  })
})

