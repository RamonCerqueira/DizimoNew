export const paymentMethods = ['CASH', 'CARD', 'PIX'] as const

export type PaymentMethod = (typeof paymentMethods)[number]

export function parsePaymentMethod(value: unknown): PaymentMethod | null {
  if (typeof value !== 'string') return null
  const upper = value.toUpperCase()
  if ((paymentMethods as readonly string[]).includes(upper)) return upper as PaymentMethod
  return null
}

export function formatPaymentMethodPtBR(method: PaymentMethod | null | undefined): string {
  if (!method) return '-'
  if (method === 'CASH') return 'Dinheiro'
  if (method === 'CARD') return 'Cartão'
  return 'PIX'
}

export function parsePositiveInt(value: unknown): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN
  if (!Number.isInteger(n) || n <= 0) return null
  return n
}

export function parseOptionalDate(value: unknown): Date | null {
  if (value == null) return null
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value)
    if (!Number.isNaN(d.getTime())) return d
  }
  return null
}

