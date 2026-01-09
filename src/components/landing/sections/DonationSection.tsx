'use client'

import type { FormEvent } from 'react'
import { useState } from 'react'

import { Button } from '@/components/ui/atoms/Button'
import { Input } from '@/components/ui/atoms/Input'
import { Textarea } from '@/components/ui/atoms/Textarea'
import { Field } from '@/components/ui/molecules/Field'

export function DonationSection() {
  const [donationAmount, setDonationAmount] = useState('')
  const [donationName, setDonationName] = useState('')
  const [donationEmail, setDonationEmail] = useState('')
  const [donationMessage, setDonationMessage] = useState('')

  const handleDonationSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    alert('Doação enviada! Você será redirecionado para o PIX.')
  }

  return (
    <section id="doacao" className="py-18 px-4 bg-[color:var(--catholic-ivory)]">
      <div className="container mx-auto">
        <div className="text-center mb-12">
          <p className="uppercase tracking-[0.22em] text-sm text-[color:rgba(21,21,21,0.65)]">Generosidade</p>
          <h2 className="font-title text-4xl md:text-5xl text-[color:var(--catholic-ink)] mt-3">Fazer uma doação</h2>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          <div className="rounded-2xl parchment p-6 md:p-8">
            <form onSubmit={handleDonationSubmit} className="space-y-4">
              <Field label="Nome Completo">
                <Input value={donationName} onChange={(e) => setDonationName(e.target.value)} required placeholder="Seu nome" />
              </Field>

              <Field label="Email">
                <Input
                  type="email"
                  value={donationEmail}
                  onChange={(e) => setDonationEmail(e.target.value)}
                  required
                  placeholder="seu@email.com"
                />
              </Field>

              <Field label="Valor da Doação (R$)">
                <Input
                  type="number"
                  value={donationAmount}
                  onChange={(e) => setDonationAmount(e.target.value)}
                  required
                  step="0.01"
                  min="1"
                  placeholder="100.00"
                />
              </Field>

              <Field label="Mensagem (opcional)">
                <Textarea
                  value={donationMessage}
                  onChange={(e) => setDonationMessage(e.target.value)}
                  placeholder="Deixe uma mensagem..."
                  rows={3}
                />
              </Field>

              <Button type="submit" variant="marian" size="md" className="w-full">
                Continuar para PIX
              </Button>
            </form>
          </div>

          <div className="rounded-2xl stone p-6 md:p-8 flex flex-col items-center justify-center text-center">
            <div className="w-full max-w-sm rounded-2xl bg-[color:rgba(251,247,239,0.06)] border border-[color:rgba(255,255,255,0.14)] p-6">
              <img src="/qr.png" alt="QR Code PIX" className="w-64 h-64 mx-auto" />
            </div>
            <p className="mt-5 text-[color:rgba(251,247,239,0.72)]">
              Escaneie o código QR com seu aplicativo bancário para realizar a doação
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

