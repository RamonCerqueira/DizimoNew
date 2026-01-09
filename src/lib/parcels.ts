import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// Valor padrão da parcela em centavos (R$ 100,00)
const DEFAULT_PARCEL_AMOUNT = 10000

/**
 * Gera parcelas automaticamente no cadastro
 * Regra: Do mês atual até dezembro do mesmo ano
 */
export async function generateParcelsOnRegistration(userId: number): Promise<void> {
  try {
    const now = new Date()
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()

    for (let month = currentMonth; month <= 12; month++) {
      const existing = await prisma.parcel.findUnique({
        where: {
          userId_month_year: {
            userId,
            month,
            year: currentYear,
          },
        },
      })

      if (!existing) {
        await prisma.parcel.create({
          data: {
            userId,
            month,
            year: currentYear,
            amount: DEFAULT_PARCEL_AMOUNT,
            status: 'pending',
          },
        })
      }
    }

    console.log(`[Parcels] Created parcels for user ${userId}`)
  } catch (error) {
    console.error('[Parcels] Error generating parcels on registration:', error)
  }
}

/**
 * Gera parcelas automaticamente em janeiro
 */
export async function generateParcelsForJanuary(): Promise<void> {
  try {
    const now = new Date()
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()

    if (currentMonth !== 1) {
      return
    }

    const activeUsers = await prisma.user.findMany({
      where: { active: true },
    })

    console.log(`[Parcels] Found ${activeUsers.length} active users for January generation`)

    for (const user of activeUsers) {
      const existingParcels = await prisma.parcel.findMany({
        where: {
          userId: user.id,
          year: currentYear,
        },
      })

      if (existingParcels.length === 0) {
        for (let month = 1; month <= 12; month++) {
          await prisma.parcel.create({
            data: {
              userId: user.id,
              month,
              year: currentYear,
              amount: DEFAULT_PARCEL_AMOUNT,
              status: 'pending',
            },
          })
        }

        console.log(`[Parcels] Created 12 parcels for user ${user.id} in January`)
      }
    }
  } catch (error) {
    console.error('[Parcels] Error generating parcels for January:', error)
  }
}

/**
 * Formata valor em centavos para formato de moeda (R$)
 */
export function formatCurrency(centavos: number): string {
  const reais = centavos / 100
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(reais)
}

/**
 * Obtém o nome do mês em português
 */
export function getMonthName(month: number): string {
  const months = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ]
  return months[month - 1] || 'Inválido'
}
