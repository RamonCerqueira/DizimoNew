import { describe, expect, it, vi } from 'vitest'

const verifyTokenMock = vi.fn(() => ({ id: 1, email: 'admin@test.com', role: 'admin' }))

vi.mock('@/lib/auth', () => ({
  extractTokenFromHeader: () => 'token',
  verifyToken: verifyTokenMock,
}))

vi.mock('@/server/payments', () => ({
  registerParcelPayment: async () => ({
    ok: true,
    updatedParcel: { id: 1, status: 'paid' },
    payment: { id: 10 },
  }),
}))

describe('PATCH /api/admin/parcels/confirm', () => {
  it('returns 200 and payment payload on success', async () => {
    const { PATCH } = await import('./route')

    const response = await PATCH({
      headers: { get: () => 'Bearer token' },
      json: async () => ({ parcelId: 1, paymentMethod: 'PIX' }),
    } as any)

    expect(response.status).toBe(200)
    const data = await response.json()
    expect(data.message).toBeTruthy()
    expect(data.payment).toBeTruthy()
  })

  it('returns 400 when paymentMethod is invalid', async () => {
    const { PATCH } = await import('./route')

    const response = await PATCH({
      headers: { get: () => 'Bearer token' },
      json: async () => ({ parcelId: 1, paymentMethod: 'BOLETO' }),
    } as any)

    expect(response.status).toBe(400)
  })

  it('returns 403 when role is conference', async () => {
    verifyTokenMock.mockReturnValueOnce({ id: 2, email: 'conf@test.com', role: 'conference' })
    const { PATCH } = await import('./route')

    const response = await PATCH({
      headers: { get: () => 'Bearer token' },
      json: async () => ({ parcelId: 1, paymentMethod: 'PIX' }),
    } as any)

    expect(response.status).toBe(403)
  })
})
