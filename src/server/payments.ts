import type { PaymentMethod } from '@/lib/financial'

type RegisterParcelPaymentParams = {
  adminId: number
  parcelId: number
  method: PaymentMethod
  paidAt: Date
  notes: string | null
}

export async function registerParcelPayment(prisma: any, params: RegisterParcelPaymentParams) {
  return prisma.$transaction(async (tx: any) => {
    const parcel = await tx.parcel.findUnique({
      where: { id: params.parcelId },
      include: { payment: true },
    })

    if (!parcel) {
      return { ok: false as const, status: 404 as const, message: 'Parcela não encontrada' }
    }

    if (parcel.payment || parcel.status === 'paid') {
      return { ok: false as const, status: 409 as const, message: 'Pagamento já registrado para esta parcela' }
    }

    const payment = await tx.payment.create({
      data: {
        parcelId: params.parcelId,
        amount: parcel.amount,
        method: params.method,
        paidAt: params.paidAt,
        notes: params.notes,
        createdById: params.adminId,
      },
    })

    const updatedParcel = await tx.parcel.update({
      where: { id: params.parcelId },
      data: {
        status: 'paid',
        paidAt: params.paidAt,
        paymentMethod: params.method,
        paidByAdminId: params.adminId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        payment: true,
      },
    })

    await tx.financialAuditLog.create({
      data: {
        action: 'PAYMENT_REGISTERED',
        adminId: params.adminId,
        parcelId: params.parcelId,
        paymentId: payment.id,
        method: params.method,
        amount: parcel.amount,
        metadata: {
          source: 'admin',
        },
      },
    })

    return { ok: true as const, updatedParcel, payment }
  })
}

