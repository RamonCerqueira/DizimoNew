'use client'

import type { FormEvent } from 'react'
import { Suspense, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

function ResetPasswordContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = useMemo(() => searchParams.get('token') ?? '', [searchParams])

  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleRequest = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, phone }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        setError(typeof data?.message === 'string' ? data.message : 'Erro ao solicitar redefinição')
        return
      }
      setSuccess(typeof data?.message === 'string' ? data.message : 'Solicitação registrada')
    } catch {
      setError('Erro ao conectar com o servidor')
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    if (newPassword !== confirmPassword) {
      setError('As senhas não coincidem')
      setLoading(false)
      return
    }

    try {
      const response = await fetch('/api/auth/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        setError(typeof data?.message === 'string' ? data.message : 'Erro ao redefinir senha')
        return
      }
      setSuccess(typeof data?.message === 'string' ? data.message : 'Senha redefinida')
      setTimeout(() => router.push('/login'), 900)
    } catch {
      setError('Erro ao conectar com o servidor')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen catholic-vitrail flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className=" rounded-2xl parchment p-8">
          <h1 className="font-title text-3xl text-[color:var(--catholic-ink)] mb-2 text-center">
            {token ? 'Definir nova senha' : 'Redefinir senha'}
          </h1>
          <p className="text-center text-sm text-[color:var(--catholic-ink-soft)] mb-6">
            {token
              ? 'Crie uma nova senha para acessar sua área.'
              : 'Confirme seus dados para receber um link de redefinição.'}
          </p>

          {error ? (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">{error}</div>
          ) : null}
          {success ? (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800">
              {success}
            </div>
          ) : null}

          {!token ? (
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-[color:rgba(26,28,34,0.18)] rounded-xl focus:ring-2 focus:ring-[color:rgba(31,74,166,0.55)] focus:border-transparent outline-none transition bg-[color:rgba(251,247,239,0.7)]"
                />
              </div>
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Nome completo
                </label>
                <input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-[color:rgba(26,28,34,0.18)] rounded-xl focus:ring-2 focus:ring-[color:rgba(31,74,166,0.55)] focus:border-transparent outline-none transition bg-[color:rgba(251,247,239,0.7)]"
                />
              </div>
              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                  Telefone cadastrado
                </label>
                <input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-[color:rgba(26,28,34,0.18)] rounded-xl focus:ring-2 focus:ring-[color:rgba(31,74,166,0.55)] focus:border-transparent outline-none transition bg-[color:rgba(251,247,239,0.7)]"
                />
              </div>
              <button type="submit" disabled={loading} className="btn btn-md btn-marian w-full">
                {loading ? 'Enviando...' : 'Enviar link de redefinição'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirm} className="space-y-4">
              <div>
                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Nova senha
                </label>
                <input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-[color:rgba(26,28,34,0.18)] rounded-xl focus:ring-2 focus:ring-[color:rgba(31,74,166,0.55)] focus:border-transparent outline-none transition bg-[color:rgba(251,247,239,0.7)]"
                />
              </div>
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                  Confirmar nova senha
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-[color:rgba(26,28,34,0.18)] rounded-xl focus:ring-2 focus:ring-[color:rgba(31,74,166,0.55)] focus:border-transparent outline-none transition bg-[color:rgba(251,247,239,0.7)]"
                />
              </div>
              <button type="submit" disabled={loading} className="btn btn-md btn-marian w-full">
                {loading ? 'Salvando...' : 'Redefinir senha'}
              </button>
            </form>
          )}

          <div className="mt-6 text-center text-sm text-gray-600">
            <Link
              href="/login"
              className="text-[color:var(--catholic-marian)] hover:text-[color:var(--catholic-marian-2)] font-semibold"
            >
              Voltar para o login
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen catholic-vitrail flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl parchment p-8 text-center text-[color:var(--catholic-ink)]">
            Carregando…
          </div>
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  )
}
