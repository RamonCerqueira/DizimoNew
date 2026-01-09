'use client'

import type { FormEvent } from 'react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function RegisterPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (password !== confirmPassword) {
      setError('As senhas não conferem')
      setLoading(false)
      return
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.message || 'Erro ao registrar')
        return
      }

      localStorage.setItem('token', data.token)
      router.push('/dizimista')
    } catch (err) {
      setError('Erro ao conectar com o servidor')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen catholic-vitrail flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="font-title text-4xl text-[color:var(--catholic-ivory)] mb-2">
            Pastoral do Dízimo
          </h1>
          <p className="text-[color:rgba(251,247,239,0.72)]">
            Igreja Católica Nossa Senhora da Piedade
          </p>
        </div>

        <div className="rounded-2xl parchment p-8">
          <h2 className="font-title text-3xl text-[color:var(--catholic-ink)] mb-6 text-center">
            Criar Conta
          </h2>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Nome Completo
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-2 border border-[color:rgba(26,28,34,0.18)] rounded-xl focus:ring-2 focus:ring-[color:rgba(31,74,166,0.55)] focus:border-transparent outline-none transition bg-[color:rgba(251,247,239,0.7)]"
                placeholder="Seu nome"
              />
            </div>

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
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                Telefone (opcional)
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2 border border-[color:rgba(26,28,34,0.18)] rounded-xl focus:ring-2 focus:ring-[color:rgba(31,74,166,0.55)] focus:border-transparent outline-none transition bg-[color:rgba(251,247,239,0.7)]"
                placeholder="(11) 99999-9999"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Senha
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-4 py-2 border border-[color:rgba(26,28,34,0.18)] rounded-xl focus:ring-2 focus:ring-[color:rgba(31,74,166,0.55)] focus:border-transparent outline-none transition bg-[color:rgba(251,247,239,0.7)]"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                Confirmar Senha
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full px-4 py-2 border border-[color:rgba(26,28,34,0.18)] rounded-xl focus:ring-2 focus:ring-[color:rgba(31,74,166,0.55)] focus:border-transparent outline-none transition bg-[color:rgba(251,247,239,0.7)]"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-md btn-primary w-full"
            >
              {loading ? 'Criando conta...' : 'Criar Conta'}
            </button>
          </form>

          <p className="text-center text-gray-600 mt-4 text-sm">
            Já tem conta?{' '}
            <Link
              href="/"
              className="text-[color:var(--catholic-marian)] hover:text-[color:var(--catholic-marian-2)] font-semibold"
            >
              Faça login aqui
            </Link>
          </p>
        </div>

        <div className="text-center mt-8 text-[color:rgba(251,247,239,0.72)] text-sm">
          <p className="font-title text-base text-[color:var(--catholic-ivory)]">
            © 2026 Igreja Católica Nossa Senhora da Piedade
          </p>
        </div>
      </div>
    </div>
  )
}
