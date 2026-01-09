'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader } from '@/components/ui/shadcn/card'
import { ShimmerButton } from '@/components/ui/magicui/shimmer-button'
import { Button as ShadButton } from '@/components/ui/shadcn/button'

type NotificationItem = {
  id: number
  title: string
  body: string
  createdAt: string
  readAt: string | null
}

export default function DizimistaAvisosPage() {
  const router = useRouter()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [markingAll, setMarkingAll] = useState(false)

  const fetchNotifications = async (token: string) => {
    setError('')
    try {
      const response = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        setError(typeof data?.message === 'string' ? data.message : 'Erro ao buscar avisos')
        return
      }
      setUnreadCount(typeof data?.unreadCount === 'number' ? data.unreadCount : 0)
      setNotifications(Array.isArray(data?.notifications) ? data.notifications : [])
    } catch {
      setError('Erro ao conectar com o servidor')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }
    void fetchNotifications(token)
  }, [router])

  const handleMarkAllRead = async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    setMarkingAll(true)
    setError('')
    try {
      const response = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        setError(typeof data?.message === 'string' ? data.message : 'Erro ao marcar como lido')
        return
      }
      await fetchNotifications(token)
    } catch {
      setError('Erro ao conectar com o servidor')
    } finally {
      setMarkingAll(false)
    }
  }

  return (
    <div className="min-h-screen stone">
      <main className="container mx-auto px-4 py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
          <div>
            <div className="font-title text-3xl text-[color:var(--catholic-ink)]">Avisos</div>
            <div className="text-sm text-[color:var(--catholic-ink-soft)]">
              {unreadCount > 0 ? `${unreadCount} não lido(s)` : 'Tudo em dia'}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ShadButton variant="ghost" onClick={() => router.push('/dizimista')}>
              Voltar
            </ShadButton>
            <ShimmerButton className="h-10 px-4" disabled={markingAll || unreadCount === 0} onClick={handleMarkAllRead}>
              {markingAll ? 'Marcando…' : 'Marcar tudo como lido'}
            </ShimmerButton>
          </div>
        </div>

        {error ? (
          <div className="mb-6 rounded-2xl border border-[color:rgba(175,55,55,0.25)] bg-[color:rgba(175,55,55,0.10)] p-4 text-[color:rgba(26,28,34,0.92)]">
            {error}
          </div>
        ) : null}

        <Card className="parchment ">
          <CardHeader>
            <div className="uppercase tracking-[0.22em] text-xs text-[color:var(--catholic-ink-soft)]">Histórico</div>
            <div className="font-title text-2xl text-[color:var(--catholic-ink)] mt-2">Mensagens recebidas</div>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {loading ? (
              <div className="text-sm text-[color:var(--catholic-ink-soft)]">Carregando…</div>
            ) : notifications.length > 0 ? (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={[
                    'rounded-2xl border p-4 bg-white/70',
                    n.readAt ? 'border-[color:rgba(26,28,34,0.10)]' : 'border-[color:rgba(212,175,55,0.35)]',
                  ].join(' ')}
                >
                  <div className="flex flex-col gap-1">
                    <div className="text-sm text-[color:var(--catholic-ink-soft)]">
                      {new Date(n.createdAt).toLocaleString('pt-BR')}
                    </div>
                    <div className="font-semibold text-[color:var(--catholic-ink)]">{n.title}</div>
                    <div className="text-sm text-[color:var(--catholic-ink)] whitespace-pre-wrap">{n.body}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-sm text-center text-[color:var(--catholic-ink-soft)]">Nenhum aviso ainda</div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

