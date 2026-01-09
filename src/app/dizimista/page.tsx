'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import { siteConfig } from '@/config/site'
import { Icon } from '@/components/ui/atoms/Icon'
import { ShimmerButton } from '@/components/ui/magicui/shimmer-button'
import { Button as ShadButton } from '@/components/ui/shadcn/button'
import { Card, CardContent, CardHeader } from '@/components/ui/shadcn/card'

interface Parcel {
  id: number
  month: number
  monthName: string
  year: number
  amount: number
  amountFormatted: string
  status: string
}

export default function DizimistaDashboard() {
  const router = useRouter()
  const [parcels, setParcels] = useState<Parcel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid'>('all')

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/')
      return
    }

    fetchParcels(token)
  }, [router])

  const fetchParcels = async (token: string) => {
    try {
      const response = await fetch('/api/parcels', {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        throw new Error('Erro ao buscar parcelas')
      }

      const data = await response.json()
      setParcels(data)
    } catch (err) {
      setError('Erro ao carregar parcelas')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen stone">
        <header className="catholic-vitrail">
          <div className="nav-shell">
            <div className="container mx-auto px-4 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[color:rgba(251,247,239,0.1)] border border-[color:rgba(212,175,55,0.35)] flex items-center justify-center text-[color:var(--catholic-gold)]">
                  <Icon name="cross" className="w-6 h-6 icon-glow" />
                </div>
                <div>
                  <div className="font-title text-2xl text-[color:var(--catholic-ivory)] leading-tight">{siteConfig.title}</div>
                  <div className="text-sm text-[color:rgba(251,247,239,0.72)]">Área do Dizimista</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <ShadButton size="sm" variant="ghost" onClick={() => router.push('/')}>
                  Voltar
                </ShadButton>
                <ShadButton size="sm" variant="ghost" onClick={() => router.push('/dizimista/avisos')}>
                  Avisos
                </ShadButton>
                <ShimmerButton className="h-10 px-4" onClick={handleLogout}>
                  Sair
                </ShimmerButton>
              </div>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-10 pt-2 mt-4">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mt-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Card key={idx} className="parchment ">
                <CardHeader>
                  <div className="h-4 w-28 rounded bg-[color:rgba(26,28,34,0.10)]" />
                </CardHeader>
                <CardContent>
                  <div className="h-8 w-20 rounded bg-[color:rgba(26,28,34,0.12)]" />
                </CardContent>
              </Card>
            ))}
          </div>
        </main>
      </div>
    )
  }

  const totalParcels = parcels.length
  const openParcels = parcels.filter((p) => p.status === 'pending').length
  const paidParcels = parcels.filter((p) => p.status === 'paid').length
  const totalPaid = parcels.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0)
  const totalPending = parcels
    .filter((p) => p.status === 'pending')
    .reduce((sum, p) => sum + p.amount, 0)

  const filteredParcels = parcels.filter((p) => {
    if (statusFilter === 'all') return true
    return p.status === statusFilter
  })

  return (
    <div className="min-h-screen stone">
      <header className="catholic-vitrail">
        <div className="nav-shell">
          <div className="container mx-auto px-4 py-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[color:rgba(251,247,239,0.1)] border border-[color:rgba(212,175,55,0.35)] flex items-center justify-center text-[color:var(--catholic-gold)]">
                <Icon name="rosary" className="w-6 h-6 icon-glow" />
              </div>
              <div>
                <div className="font-title text-2xl text-[color:var(--catholic-ivory)] leading-tight">{siteConfig.title}</div>
                <div className="text-sm text-[color:rgba(251,247,239,0.72)]">Área do Dizimista</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ShadButton size="sm" variant="ghost" onClick={() => router.push('/')}>
                Voltar
              </ShadButton>
              <ShadButton size="sm" variant="ghost" onClick={() => router.push('/dizimista/avisos')}>
                Avisos
              </ShadButton>
              <ShimmerButton className="h-10 px-4" onClick={handleLogout}>
                Sair
              </ShimmerButton>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-10">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="parchment ">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-[color:var(--catholic-ink-soft)]">Total de parcelas</div>
                  <div className="mt-2 text-4xl font-title text-[color:var(--catholic-ink)]">{totalParcels}</div>
                </div>
                <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.90)] text-[color:var(--catholic-gold)]">
                  <Icon name="cross" className="w-5 h-5 icon-glow" />
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="text-sm text-[color:var(--catholic-ink-soft)]">Histórico completo do seu compromisso</div>
            </CardContent>
          </Card>

          <Card className="parchment ">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-[color:var(--catholic-ink-soft)]">Pendentes</div>
                  <div className="mt-2 text-4xl font-title text-[color:var(--catholic-ink)]">{openParcels}</div>
                </div>
                <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.90)] text-[color:rgba(243,212,131,0.98)]">
                  <Icon name="chalice" className="w-5 h-5 icon-glow" />
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="text-sm text-[color:var(--catholic-ink-soft)]">
                Total: {(totalPending / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </div>
            </CardContent>
          </Card>

          <Card className="parchment ">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-[color:var(--catholic-ink-soft)]">Pagas</div>
                  <div className="mt-2 text-4xl font-title text-[color:var(--catholic-ink)]">{paidParcels}</div>
                </div>
                <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.90)] text-[color:rgba(46,102,209,0.92)]">
                  <Icon name="dove" className="w-5 h-5 icon-glow" />
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="text-sm text-[color:var(--catholic-ink-soft)]">
                Total: {(totalPaid / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </div>
            </CardContent>
          </Card>

          <Card className="parchment ">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-[color:var(--catholic-ink-soft)]">Situação</div>
                  <div className="mt-2 text-2xl font-title text-[color:var(--catholic-ink)]">
                    {openParcels > 0 ? 'Em aberto' : 'Em dia'}
                  </div>
                </div>
                <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.90)] text-[color:var(--catholic-gold)]">
                  <Icon name="rosary" className="w-5 h-5 icon-glow" />
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="text-sm text-[color:var(--catholic-ink-soft)]">Use o PIX para regularizar rapidamente</div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <Card className="parchment ">
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="uppercase tracking-[0.22em] text-xs text-[color:var(--catholic-ink-soft)]">Doação</div>
                  <h2 className="font-title text-2xl text-[color:var(--catholic-ink)] mt-2">PIX / QR Code</h2>
                </div>
                <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.90)] text-[color:var(--catholic-gold)]">
                  <Icon name="chalice" className="w-5 h-5 icon-glow" />
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="text-sm text-[color:var(--catholic-ink-soft)]">
                Escaneie o código para realizar o pagamento. Em caso de dúvida, fale com a pastoral.
              </div>
              <div className="mt-5 flex justify-center">
                <div className="rounded-2xl border border-[color:rgba(212,175,55,0.28)] bg-[color:rgba(251,247,239,0.86)] p-4">
                  <img src="/qr.png" alt="QR Code PIX" className="w-56 h-56" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="parchment  lg:col-span-2">
            <CardHeader>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="uppercase tracking-[0.22em] text-xs text-[color:var(--catholic-ink-soft)]">
                    Histórico
                  </div>
                  <h2 className="font-title text-2xl text-[color:var(--catholic-ink)] mt-2">Minhas parcelas</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <ShadButton
                    size="sm"
                    variant={statusFilter === 'all' ? 'default' : 'secondary'}
                    onClick={() => setStatusFilter('all')}
                  >
                    Todas
                  </ShadButton>
                  <ShadButton
                    size="sm"
                    variant={statusFilter === 'pending' ? 'default' : 'secondary'}
                    onClick={() => setStatusFilter('pending')}
                  >
                    Pendentes
                  </ShadButton>
                  <ShadButton
                    size="sm"
                    variant={statusFilter === 'paid' ? 'default' : 'secondary'}
                    onClick={() => setStatusFilter('paid')}
                  >
                    Pagas
                  </ShadButton>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-4">
              {error ? (
                <div className="rounded-2xl border border-[color:rgba(175,55,55,0.25)] bg-[color:rgba(175,55,55,0.08)] p-4 text-[color:rgba(110,20,20,0.92)]">
                  {error}
                </div>
              ) : null}

              {filteredParcels.length > 0 ? (
                <div className="mt-4 overflow-x-auto">
                  <table className="min-w-[680px] w-full text-left">
                    <thead>
                      <tr className="text-sm text-[color:var(--catholic-ink-soft)]">
                        <th className="py-3 px-3 font-semibold">Mês</th>
                        <th className="py-3 px-3 font-semibold">Ano</th>
                        <th className="py-3 px-3 font-semibold">Valor</th>
                        <th className="py-3 px-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredParcels.map((parcel) => (
                        <tr
                          key={parcel.id}
                          className="border-t border-[color:rgba(26,28,34,0.10)] hover:bg-[color:rgba(26,28,34,0.04)] transition"
                        >
                          <td className="py-4 px-3 text-[color:var(--catholic-ink)]">{parcel.monthName}</td>
                          <td className="py-4 px-3 text-[color:var(--catholic-ink)]">{parcel.year}</td>
                          <td className="py-4 px-3 font-semibold text-[color:var(--catholic-ink)]">{parcel.amountFormatted}</td>
                          <td className="py-4 px-3">
                            <span
                              className={[
                                'inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ring-1',
                                parcel.status === 'paid'
                                  ? 'bg-[color:rgba(46,102,209,0.10)] text-[color:rgba(18,44,120,0.92)] ring-[color:rgba(46,102,209,0.30)]'
                                  : 'bg-[color:rgba(212,175,55,0.14)] text-[color:rgba(92,64,10,0.92)] ring-[color:rgba(212,175,55,0.35)]',
                              ].join(' ')}
                            >
                              {parcel.status === 'paid' ? '✓ Pago' : '⏳ Pendente'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-[color:rgba(26,28,34,0.10)] bg-[color:rgba(26,28,34,0.04)] p-6 text-center text-[color:var(--catholic-ink-soft)]">
                  Nenhuma parcela encontrada
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-10 text-center text-sm text-[color:rgba(251,247,239,0.70)]">
          © {siteConfig.year} {siteConfig.parishName} — Pastoral do Dízimo
        </div>
      </main>
    </div>
  )
}
