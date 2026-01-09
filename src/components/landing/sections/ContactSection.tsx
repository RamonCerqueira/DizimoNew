'use client'

import type { FormEvent } from 'react'
import { useState } from 'react'

import { useSiteConfig } from '@/components/providers/SiteConfigProvider'
import { Button } from '@/components/ui/atoms/Button'
import { Input } from '@/components/ui/atoms/Input'
import { Textarea } from '@/components/ui/atoms/Textarea'
import { Field } from '@/components/ui/molecules/Field'

export function ContactSection() {
  const { address, phone, email } = useSiteConfig()
  const [contactName, setContactName] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [contactMessage, setContactMessage] = useState('')

  const handleContactSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    alert('Mensagem enviada com sucesso!')
    setContactName('')
    setContactEmail('')
    setContactMessage('')
  }

  return (
    <section id="contato" className="py-18 px-4 bg-[color:rgba(243,234,214,0.65)]">
      <div className="container mx-auto max-w-3xl">
        <div className="text-center mb-12">
          <p className="uppercase tracking-[0.22em] text-sm text-[color:rgba(21,21,21,0.65)]">Comunicação</p>
          <h2 className="font-title text-4xl md:text-5xl text-[color:var(--catholic-ink)] mt-3">Entre em contato</h2>
        </div>

        <div className="rounded-2xl parchment p-6 md:p-8">
          <form onSubmit={handleContactSubmit} className="space-y-4">
            <Field label="Nome">
              <Input value={contactName} onChange={(e) => setContactName(e.target.value)} required placeholder="Seu nome" />
            </Field>

            <Field label="Email">
              <Input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                required
                placeholder="seu@email.com"
              />
            </Field>

            <Field label="Mensagem">
              <Textarea
                value={contactMessage}
                onChange={(e) => setContactMessage(e.target.value)}
                required
                placeholder="Sua mensagem..."
                rows={5}
              />
            </Field>

            <Button type="submit" variant="purple" size="md" className="w-full">
              Enviar Mensagem
            </Button>
          </form>

          <div className="mt-10 grid md:grid-cols-3 gap-5 text-center">
            <div>
              <h3 className="font-title text-xl text-[color:var(--catholic-marian)] mb-2">Endereço</h3>
              <p className="text-[color:rgba(21,21,21,0.72)]">
                {address.line1}
                <br />
                {address.line2}
              </p>
            </div>
            <div>
              <h3 className="font-title text-xl text-[color:var(--catholic-marian)] mb-2">Telefone</h3>
              <p className="text-[color:rgba(21,21,21,0.72)]">{phone}</p>
            </div>
            <div>
              <h3 className="font-title text-xl text-[color:var(--catholic-marian)] mb-2">Email</h3>
              <p className="text-[color:rgba(21,21,21,0.72)]">{email}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
