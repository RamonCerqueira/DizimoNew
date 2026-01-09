'use client'

import { useRef, useEffect } from 'react'

import { useUI } from '@/components/providers/UIProvider'
import { LinkButton } from '@/components/ui/atoms/LinkButton'
import { Modal } from '@/components/ui/organisms/Modal'

export function LoginModal() {
  const { loginOpen, closeLogin } = useUI()
  const ctaRef = useRef<HTMLAnchorElement | null>(null)

  useEffect(() => {
    if (!loginOpen) return
    const t = window.setTimeout(() => ctaRef.current?.focus(), 0)
    return () => window.clearTimeout(t)
  }, [loginOpen])

  return (
    <Modal open={loginOpen} onClose={closeLogin} labelledBy="login-title" describedBy="login-desc">
      <div className="rounded-2xl parchment p-7 w-full max-w-md">
        <button
          type="button"
          onClick={closeLogin}
          className="float-right text-[color:rgba(21,21,21,0.55)] hover:text-[color:rgba(21,21,21,0.8)] text-2xl"
          aria-label="Fechar"
        >
          ×
        </button>
        <h2 id="login-title" className="font-title text-3xl text-[color:var(--catholic-ink)] mb-4 text-center">
          Login
        </h2>
        <p id="login-desc" className="text-center text-[color:rgba(21,21,21,0.7)] mb-5 text-lg">
          Acesse seu painel de dízimos
        </p>
        <LinkButton
          href="/login"
          variant="marian"
          size="md"
          className="w-full"
          ref={ctaRef}
          onClick={closeLogin}
        >
          Ir para Login
        </LinkButton>
      </div>
    </Modal>
  )
}
