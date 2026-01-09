import { describe, expect, it } from 'vitest'

import { parsePaymentMethod, parsePositiveInt } from './financial'

describe('financial', () => {
  it('parsePaymentMethod accepts CASH/CARD/PIX (case-insensitive)', () => {
    expect(parsePaymentMethod('cash')).toBe('CASH')
    expect(parsePaymentMethod('CARD')).toBe('CARD')
    expect(parsePaymentMethod('Pix')).toBe('PIX')
  })

  it('parsePaymentMethod rejects invalid values', () => {
    expect(parsePaymentMethod(undefined)).toBe(null)
    expect(parsePaymentMethod(null)).toBe(null)
    expect(parsePaymentMethod('')).toBe(null)
    expect(parsePaymentMethod('BOLETO')).toBe(null)
  })

  it('parsePositiveInt only accepts positive integers', () => {
    expect(parsePositiveInt(1)).toBe(1)
    expect(parsePositiveInt('2')).toBe(2)
    expect(parsePositiveInt(0)).toBe(null)
    expect(parsePositiveInt(-1)).toBe(null)
    expect(parsePositiveInt(1.5)).toBe(null)
    expect(parsePositiveInt('x')).toBe(null)
  })
})

