import nodemailer from 'nodemailer'

let transporter: nodemailer.Transporter | null = null

function getTransporter(): nodemailer.Transporter {
  if (transporter) return transporter

  const smtpHost = typeof process.env.SMTP_HOST === 'string' ? process.env.SMTP_HOST : ''
  const smtpPort = typeof process.env.SMTP_PORT === 'string' ? process.env.SMTP_PORT : ''
  const smtpSecure = process.env.SMTP_SECURE === 'true'
  const smtpUser = typeof process.env.SMTP_USER === 'string' ? process.env.SMTP_USER : ''
  const smtpPassword = typeof process.env.SMTP_PASSWORD === 'string' ? process.env.SMTP_PASSWORD : ''

  if (!smtpUser || !smtpPassword) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SMTP_USER/SMTP_PASSWORD não configurados')
    }
    transporter = nodemailer.createTransport({ jsonTransport: true })
    return transporter
  }

  transporter = nodemailer.createTransport({
    host: smtpHost || 'smtp.gmail.com',
    port: Number.parseInt(smtpPort || '587', 10),
    secure: smtpSecure,
    auth: {
      user: smtpUser,
      pass: smtpPassword,
    },
  })

  return transporter
}

/**
 * Enviar email de confirmação de pagamento
 */
export async function sendPaymentConfirmationEmail(
  to: string,
  userName: string,
  month: string,
  year: number,
  amount: string
): Promise<boolean> {
  try {
    const subject = `Confirmação de Pagamento - Dízimo ${month}/${year}`
    const htmlBody = `
      <h2>Confirmação de Pagamento</h2>
      <p>Prezado(a) ${userName},</p>
      <p>Seu pagamento de dízimo foi confirmado com sucesso!</p>
      <p><strong>Detalhes:</strong></p>
      <ul>
        <li>Mês: ${month}/${year}</li>
        <li>Valor: ${amount}</li>
        <li>Status: <span style="color: green;">✓ Confirmado</span></li>
      </ul>
      <p>Obrigado por sua contribuição à Igreja Católica Nossa Senhora da Piedade.</p>
      <p>Que Deus abençoe você e sua família!</p>
      <hr>
      <p style="font-size: 12px; color: #666;">
        Este é um email automático. Por favor, não responda.
      </p>
    `

    await getTransporter().sendMail({
      from: process.env.SMTP_FROM || 'noreply@pastoral-dizimo.com',
      to,
      subject,
      html: htmlBody,
    })

    console.log(`[Email] Payment confirmation sent to ${to}`)
    return true
  } catch (error) {
    console.error('[Email] Error sending payment confirmation:', error)
    return false
  }
}

/**
 * Enviar email de confirmação de doação
 */
export async function sendDonationConfirmationEmail(
  to: string,
  donorName: string,
  amount: string
): Promise<boolean> {
  try {
    const subject = 'Confirmação de Doação - Igreja Nossa Senhora da Piedade'
    const htmlBody = `
      <h2>Confirmação de Doação</h2>
      <p>Prezado(a) ${donorName},</p>
      <p>Sua doação foi recebida com sucesso!</p>
      <p><strong>Detalhes:</strong></p>
      <ul>
        <li>Valor: ${amount}</li>
        <li>Status: <span style="color: green;">✓ Confirmado</span></li>
      </ul>
      <p>Obrigado por sua generosidade e apoio à Igreja Católica Nossa Senhora da Piedade.</p>
      <p>Que Deus abençoe você abundantemente!</p>
      <hr>
      <p style="font-size: 12px; color: #666;">
        Este é um email automático. Por favor, não responda.
      </p>
    `

    await getTransporter().sendMail({
      from: process.env.SMTP_FROM || 'noreply@pastoral-dizimo.com',
      to,
      subject,
      html: htmlBody,
    })

    console.log(`[Email] Donation confirmation sent to ${to}`)
    return true
  } catch (error) {
    console.error('[Email] Error sending donation confirmation:', error)
    return false
  }
}

/**
 * Testar conexão SMTP
 */
export async function testEmailConnection(): Promise<boolean> {
  try {
    await getTransporter().verify()
    console.log('[Email] SMTP connection verified')
    return true
  } catch (error) {
    console.error('[Email] SMTP connection failed:', error)
    return false
  }
}

export async function sendPasswordResetEmail(to: string, userName: string, resetUrl: string): Promise<boolean> {
  try {
    const subject = 'Redefinição de senha - Pastoral do Dízimo'
    const htmlBody = `
      <h2>Redefinição de senha</h2>
      <p>Olá, ${userName},</p>
      <p>Recebemos uma solicitação para redefinir sua senha.</p>
      <p><a href="${resetUrl}">Clique aqui para definir uma nova senha</a></p>
      <p>Se você não solicitou, ignore este email. Este link expira em 30 minutos.</p>
      <hr>
      <p style="font-size: 12px; color: #666;">
        Este é um email automático. Por favor, não responda.
      </p>
    `

    await getTransporter().sendMail({
      from: process.env.SMTP_FROM || 'noreply@pastoral-dizimo.com',
      to,
      subject,
      html: htmlBody,
    })

    console.log(`[Email] Password reset sent to ${to}`)
    return true
  } catch (error) {
    console.error('[Email] Error sending password reset:', error)
    return false
  }
}

export async function sendHtmlEmail(to: string, subject: string, htmlBody: string): Promise<boolean> {
  try {
    await getTransporter().sendMail({
      from: process.env.SMTP_FROM || 'noreply@pastoral-dizimo.com',
      to,
      subject,
      html: htmlBody,
    })
    return true
  } catch (error) {
    console.error('[Email] Error sending email:', error)
    return false
  }
}
