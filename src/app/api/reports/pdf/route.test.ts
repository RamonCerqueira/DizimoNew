import { describe, expect, it, vi } from 'vitest'

const verifyTokenMock = vi.fn(() => ({ id: 1, email: 'admin@test.com', role: 'admin' }))

vi.mock('@/lib/auth', () => ({
  extractTokenFromHeader: () => 'token',
  verifyToken: verifyTokenMock,
}))

vi.mock('@prisma/client', () => {
  class PrismaClient {
    parcel = {
      findMany: async () => [
        {
          id: 1,
          month: 1,
          year: 2025,
          amount: 10000,
          status: 'paid',
          paymentMethod: 'PIX',
          payment: { method: 'PIX', paidAt: new Date().toISOString() },
          user: { id: 10, name: 'João', email: 'joao@test.com' },
        },
      ],
    }

    financialAuditLog = {
      create: async () => ({ id: 1 }),
    }
  }

  return { PrismaClient }
})

vi.mock('jspdf', () => {
  class JsPDFMock {
    internal = {
      pageSize: {
        getWidth: () => 210,
        getHeight: () => 297,
      },
    }

    lastAutoTable = { finalY: 120 }

    setFillColor() {}
    rect() {}
    setTextColor() {}
    setFontSize() {}
    text() {}

    autoTable() {
      this.lastAutoTable = { finalY: 120 }
    }

    output() {
      return new ArrayBuffer(8)
    }
  }

  return { default: JsPDFMock }
})

vi.mock('jspdf-autotable', () => ({}))

describe('POST /api/reports/pdf', () => {
  it('returns application/pdf on success', async () => {
    const { POST } = await import('./route')

    const response = await POST({
      headers: { get: () => 'Bearer token' },
      json: async () => ({ type: 'comparison' }),
    } as any)

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/pdf')
  })

  it('allows conference role to generate reports', async () => {
    verifyTokenMock.mockReturnValueOnce({ id: 2, email: 'conf@test.com', role: 'conference' })
    const { POST } = await import('./route')

    const response = await POST({
      headers: { get: () => 'Bearer token' },
      json: async () => ({ type: 'annual', year: 2025 }),
    } as any)

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/pdf')
  })

  it('returns 400 for invalid type', async () => {
    const { POST } = await import('./route')

    const response = await POST({
      headers: { get: () => 'Bearer token' },
      json: async () => ({ type: 'invalid' }),
    } as any)

    expect(response.status).toBe(400)
    const data = await response.json()
    expect(typeof data.message).toBe('string')
  })
})
