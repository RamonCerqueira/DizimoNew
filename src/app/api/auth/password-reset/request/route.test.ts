import { describe, expect, it, vi } from 'vitest'

const userFindUniqueMock = vi.fn(async () => ({
  id: 11,
  name: 'João da Silva',
  email: 'joao@test.com',
  phone: '(11) 99999-0000',
  role: 'user',
  active: true,
}))

const resetCountMock = vi.fn(async () => 0)
const resetCreateMock = vi.fn(async () => ({ id: 1 }))

const sendPasswordResetEmailMock = vi.fn(async () => true)

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: userFindUniqueMock },
    passwordResetRequest: {
      count: resetCountMock,
      create: resetCreateMock,
    },
  },
}))

vi.mock('@/lib/email', () => ({
  sendPasswordResetEmail: sendPasswordResetEmailMock,
}))

describe('POST /api/auth/password-reset/request', () => {
  it('returns 200 and creates reset when data matches', async () => {
    const { POST } = await import('./route')
    const response = await POST({
      json: async () => ({ email: 'joao@test.com', name: 'Joao  da   Silva', phone: '11 99999-0000' }),
      headers: { get: () => null },
    } as any)

    expect(response.status).toBe(200)
    expect(resetCreateMock).toHaveBeenCalledTimes(1)
    expect(sendPasswordResetEmailMock).toHaveBeenCalledTimes(1)
  })

  it('returns 200 and does not create reset when data mismatches', async () => {
    resetCreateMock.mockClear()
    sendPasswordResetEmailMock.mockClear()

    const { POST } = await import('./route')
    const response = await POST({
      json: async () => ({ email: 'joao@test.com', name: 'Outro Nome', phone: '11 99999-0000' }),
      headers: { get: () => null },
    } as any)

    expect(response.status).toBe(200)
    expect(resetCreateMock).not.toHaveBeenCalled()
    expect(sendPasswordResetEmailMock).not.toHaveBeenCalled()
  })
})

