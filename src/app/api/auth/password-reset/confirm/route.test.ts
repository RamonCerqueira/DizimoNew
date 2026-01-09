import { describe, expect, it, vi } from 'vitest'

const resetFindFirstMock = vi.fn(async () => ({ id: 5, userId: 11 }))
const userUpdateMock = vi.fn(async () => ({ id: 11 }))
const resetUpdateMock = vi.fn(async () => ({ id: 5 }))
const resetUpdateManyMock = vi.fn(async () => ({ count: 0 }))
const transactionMock = vi.fn(async (items: any[]) => Promise.all(items))

const hashPasswordMock = vi.fn(async () => 'hashed')

vi.mock('@/lib/prisma', () => ({
  prisma: {
    passwordResetRequest: {
      findFirst: resetFindFirstMock,
      update: resetUpdateMock,
      updateMany: resetUpdateManyMock,
    },
    user: { update: userUpdateMock },
    $transaction: transactionMock,
  },
}))

vi.mock('@/lib/auth', () => ({
  hashPassword: hashPasswordMock,
}))

describe('POST /api/auth/password-reset/confirm', () => {
  it('updates password and marks reset as used', async () => {
    const { POST } = await import('./route')
    const response = await POST({
      json: async () => ({ token: 'token', newPassword: 'novaSenha123' }),
    } as any)

    expect(response.status).toBe(200)
    expect(hashPasswordMock).toHaveBeenCalledTimes(1)
    expect(transactionMock).toHaveBeenCalledTimes(1)
    expect(userUpdateMock).toHaveBeenCalled()
    expect(resetUpdateMock).toHaveBeenCalled()
  })

  it('returns 400 for short password', async () => {
    const { POST } = await import('./route')
    const response = await POST({
      json: async () => ({ token: 'token', newPassword: '123' }),
    } as any)
    expect(response.status).toBe(400)
  })
})

