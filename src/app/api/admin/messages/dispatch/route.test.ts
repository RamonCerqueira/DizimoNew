import { describe, expect, it, vi } from 'vitest'

const messageFindManyMock = vi.fn(async () => [
  { id: 1, subject: 'Teste', body: 'Olá', audience: { type: 'all' } },
])
const userFindManyMock = vi.fn(async () => [
  { id: 10, name: 'A' },
  { id: 11, name: 'B' },
])
const notificationCreateManyMock = vi.fn(async () => ({ count: 2 }))
const messageUpdateMock = vi.fn(async () => ({ id: 1 }))
const adminAuditCreateMock = vi.fn(async () => ({ id: 1 }))
const transactionMock = vi.fn(async (items: any[]) => Promise.all(items))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    message: { findMany: messageFindManyMock, update: messageUpdateMock },
    user: { findMany: userFindManyMock },
    notification: { createMany: notificationCreateManyMock },
    adminAuditLog: { create: adminAuditCreateMock },
    $transaction: transactionMock,
  },
}))

vi.mock('@/lib/auth', () => ({
  extractTokenFromHeader: () => 'token',
  verifyToken: () => ({ id: 1, email: 'admin@test.com', role: 'admin' }),
  hasRoleAtLeast: () => true,
}))

describe('POST /api/admin/messages/dispatch', () => {
  it('dispatches scheduled messages and creates notifications', async () => {
    const { POST } = await import('./route')
    const response = await POST({ headers: { get: () => 'Bearer token' } } as any)
    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.dispatchedMessages).toBe(1)
    expect(notificationCreateManyMock).toHaveBeenCalled()
    expect(messageUpdateMock).toHaveBeenCalled()
  })
})

