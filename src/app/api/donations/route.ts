import { NextRequest, NextResponse } from 'next/server'
import { sendDonationConfirmationEmail } from '@/lib/email'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, phone, amount, message } = body

    // Validações
    if (!name || !email || !amount) {
      return NextResponse.json(
        { message: 'Nome, email e valor são obrigatórios' },
        { status: 400 }
      )
    }

    if (amount < 1) {
      return NextResponse.json(
        { message: 'Valor deve ser maior que R$ 1,00' },
        { status: 400 }
      )
    }

    // TODO: Salvar doação no banco de dados
    // TODO: Gerar PIX dinâmico ou redirecionar para PIX estático

    // Enviar email de confirmação
    const amountFormatted = (amount / 100).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    })

    await sendDonationConfirmationEmail(email, name, amountFormatted)

    return NextResponse.json({
      message: 'Doação registrada com sucesso!',
      donation: {
        name,
        email,
        phone,
        amount,
        message,
      },
      // TODO: Retornar URL do PIX dinâmico
      pixUrl: '/qr.png', // Placeholder
    })
  } catch (error) {
    console.error('Donation error:', error)
    return NextResponse.json(
      { message: 'Erro ao processar doação' },
      { status: 500 }
    )
  }
}
