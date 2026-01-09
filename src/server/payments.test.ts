import { describe, expect, it } from 'vitest'

import { registerParcelPayment } from './payments'

function makeTx(overrides: Partial<any> = {}) {
  return {
    parcel: {
      findUnique: async () => null,
      update: async () => null,
      ...overrides.parcel,
    },
    payment: {
      create: async () => null,
      ...overrides.payment,
    },
    financialAuditLog: {
      create: async () => null,
      ...overrides.financialAuditLog,
    },
  }
}

function makePrisma(tx: any) {
  return {
    $transaction: async (cb: any) => cb(tx),
  }
}

describe('registerParcelPayment', () => {
  it('returns 404 when parcel is missing', async () => {
    const tx = makeTx({
      parcel: { findUnique: async () => null },
    })

    const result = await registerParcelPayment(makePrisma(tx), {
      adminId: 1,
      parcelId: 10,
      method: 'PIX',
      paidAt: new Date(),
      notes: null,
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(404)
    }
  })

  it('returns 409 when payment already exists', async () => {
    const tx = makeTx({
      parcel: { findUnique: async () => ({ id: 10, amount: 10000, status: 'pending', payment: { id: 1 } }) },
    })

    const result = await registerParcelPayment(makePrisma(tx), {
      adminId: 1,
      parcelId: 10,
      method: 'CASH',
      paidAt: new Date(),
      notes: null,
    })

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(409)
    }
  })

  it('registers payment, updates parcel and writes audit log', async () => {
    let paymentCreateCalled = false
    let parcelUpdateCalled = false
    let auditCalled = false

    const tx = makeTx({
      parcel: {
        findUnique: async () => ({ id: 10, amount: 10000, status: 'pending', payment: null }),
        update: async () => {
          parcelUpdateCalled = true
          return { id: 10, status: 'paid', payment: { id: 99 } }
        },
      },
      payment: {
        create: async () => {
          paymentCreateCalled = true
          return { id: 99 }
        },
      },
      financialAuditLog: {
        create: async () => {
          auditCalled = true
          return { id: 1 }
        },
      },
    })

    const result = await registerParcelPayment(makePrisma(tx), {
      adminId: 1,
      parcelId: 10,
      method: 'CARD',
      paidAt: new Date(),
      notes: 'ok',
    })

    expect(result.ok).toBe(true)
    expect(paymentCreateCalled).toBe(true)
    expect(parcelUpdateCalled).toBe(true)
    expect(auditCalled).toBe(true)
  })
})

