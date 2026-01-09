'use client'

import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

import { Card, CardContent, CardHeader } from '@/components/ui/shadcn/card'
import { Button as ShadButton } from '@/components/ui/shadcn/button'
import { ShimmerButton } from '@/components/ui/magicui/shimmer-button'

function decodeAdminRoleFromToken(token: string): 'admin' | 'conference' | null {
  try {
    const payloadPart = token.split('.')[1]
    if (!payloadPart) return null
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const json = atob(padded)
    const payload = JSON.parse(json) as any
    const role = payload?.role
    return role === 'admin' || role === 'conference' ? role : null
  } catch {
    return null
  }
}

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const forbidden = new URLSearchParams(window.location.search).get('forbidden')
    if (forbidden === '1') setError('Acesso restrito ao painel administrativo')

    const existingToken = localStorage.getItem('token')
    if (existingToken && decodeAdminRoleFromToken(existingToken)) {
      router.push('/admin')
    }
  }, [router])

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        setError((data as any)?.message || 'Erro ao fazer login')
        return
      }

      const role = (data as any)?.user?.role
      const token = (data as any)?.token
      if (typeof token !== 'string' || token.length < 10) {
        setError('Resposta inválida do servidor')
        return
      }
      if (role !== 'admin' && role !== 'conference') {
        setError('Esta conta não possui acesso ao painel administrativo')
        return
      }

      localStorage.setItem('token', token)
      router.push('/admin')
    } catch {
      setError('Erro ao conectar com o servidor')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen stone">
      <header className="catholic-vitrail mb-5">
        <div className="nav-shell">
          <div className="container mx-auto px-4 py-5 flex items-center justify-between">
            <div>
              <div className="font-title text-2xl text-[color:var(--catholic-ivory)] leading-tight">Painel Administrativo</div>
              <div className="text-sm text-[color:rgba(251,247,239,0.72)]">Acesso restrito</div>
            </div>
            <ShadButton size="sm" variant="ghost" onClick={() => router.push('/')}>
              Voltar
            </ShadButton>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-10 flex items-center justify-center">
        <Card className="parchment  w-full max-w-md">
          <CardHeader>
            <div className="font-title text-3xl text-[color:var(--catholic-ink)] text-center">Login do Admin</div>
            <div className="text-sm text-center text-[color:var(--catholic-ink-soft)] mt-2">
              Administrador ou Conferência
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {error ? (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4" aria-busy={loading}>
              <div>
                <label className="block text-sm font-semibold text-[color:var(--catholic-ink)] mb-1" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                  className="w-full h-11 rounded-xl border border-[color:rgba(26,28,34,0.18)] bg-[color:rgba(251,247,239,0.7)] px-4 text-[color:var(--catholic-ink)] outline-none transition focus-visible:ring-2 focus-visible:ring-[color:rgba(31,74,166,0.55)]"
                  placeholder="admin@paroquia.com"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[color:var(--catholic-ink)] mb-1" htmlFor="password">
                  Senha
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  className="w-full h-11 rounded-xl border border-[color:rgba(26,28,34,0.18)] bg-[color:rgba(251,247,239,0.7)] px-4 text-[color:var(--catholic-ink)] outline-none transition focus-visible:ring-2 focus-visible:ring-[color:rgba(31,74,166,0.55)]"
                  placeholder="••••••••"
                />
              </div>

              <ShimmerButton type="submit" disabled={loading} className="w-full h-11 justify-center">
                {loading ? 'Entrando…' : 'Entrar'}
              </ShimmerButton>
            </form>

            <div className="mt-6 text-center text-sm text-(--catholic-ink-soft)">
              Dizimista?{' '}
              <Link href="/login" className="font-semibold text-(--catholic-marian) hover:underline">
                Ir para login do Dizimista
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
