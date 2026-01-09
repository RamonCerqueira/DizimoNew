'use client'

import { useMemo, useRef, useState, useEffect } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Line, Bar, Pie } from 'react-chartjs-2'

import { Icon } from '@/components/ui/atoms/Icon'
import { Card, CardContent, CardHeader } from '@/components/ui/shadcn/card'
import { Button as ShadButton } from '@/components/ui/shadcn/button'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
)

interface DashboardStats {
  totalRecebido: number
  totalPendente: number
  totalDizimistas: number
  percentualPagamento: number
  paidCount: number
  pendingCount: number
}

interface ChartDataPoint {
  label: string
  value: number
}

type PaymentMethod = 'PIX' | 'CASH' | 'CARD'

type DashboardResponse = {
  stats: DashboardStats
  charts: {
    arrecadacaoMensal: Array<ChartDataPoint & { year: number; month: number }>
    metodosPagamento: Array<{ label: PaymentMethod; value: number }>
    statusValores: { paid: number; pending: number }
  }
  recent: Array<{
    id: number
    paidAt: string | null
    userName: string
    userEmail: string
    month: number
    year: number
    amount: number
    paymentMethod: PaymentMethod | null
    status: string
  }>
  updatedAt: string
  range: { startYear: number; startMonth: number; endYear: number; endMonth: number }
  filters: { status: 'all' | 'paid' | 'pending'; method: 'all' | PaymentMethod }
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function formatMonthInputValue(year: number, month: number): string {
  return `${year}-${pad2(month)}`
}

function currencyBRLFromCents(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatPaymentMethod(method: PaymentMethod | null): string {
  if (method === 'PIX') return 'PIX'
  if (method === 'CASH') return 'Dinheiro'
  if (method === 'CARD') return 'Cartão'
  return '-'
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalRecebido: 0,
    totalPendente: 0,
    totalDizimistas: 0,
    percentualPagamento: 0,
    paidCount: 0,
    pendingCount: 0,
  })

  const [chartData, setChartData] = useState<ChartDataPoint[]>([])
  const [methodData, setMethodData] = useState<Array<{ label: PaymentMethod; value: number }>>([
    { label: 'PIX', value: 0 },
    { label: 'CASH', value: 0 },
    { label: 'CARD', value: 0 },
  ])
  const [recent, setRecent] = useState<DashboardResponse['recent']>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null)
  const [updatedPulse, setUpdatedPulse] = useState(false)

  const [startMonth, setStartMonth] = useState('')
  const [endMonth, setEndMonth] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all')
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all')
  const [refreshing, setRefreshing] = useState(false)

  const pollRef = useRef<number | null>(null)
  const lastPayloadHashRef = useRef<string>('')

  const buildQuery = useMemo(() => {
    const params = new URLSearchParams()
    if (startMonth) params.set('start', startMonth)
    if (endMonth) params.set('end', endMonth)
    if (statusFilter !== 'all') params.set('status', statusFilter)
    if (methodFilter !== 'all') params.set('method', methodFilter)
    const qs = params.toString()
    return qs ? `?${qs}` : ''
  }, [startMonth, endMonth, statusFilter, methodFilter])

  const fetchDashboard = async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent === true
    const token = localStorage.getItem('token')
    if (!token) {
      setError('Sessão expirada. Faça login novamente.')
      setLoading(false)
      return
    }

    if (!silent) setRefreshing(true)
    setError('')

    try {
      const response = await fetch(`/api/admin/dashboard${buildQuery}`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = (await response.json().catch(() => null)) as DashboardResponse | null

      if (!response.ok) {
        const message = typeof (data as any)?.message === 'string' ? (data as any).message : 'Erro ao buscar dados'
        setError(message)
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem('token')
        }
        return
      }

      if (!data) {
        setError('Dados indisponíveis no momento')
        return
      }

      if (!startMonth || !endMonth) {
        setStartMonth(formatMonthInputValue(data.range.startYear, data.range.startMonth))
        setEndMonth(formatMonthInputValue(data.range.endYear, data.range.endMonth))
      }

      setStats(data.stats)
      setChartData(data.charts.arrecadacaoMensal.map((p) => ({ label: p.label, value: p.value })))
      setMethodData(data.charts.metodosPagamento)
      setRecent(data.recent)
      setLastUpdatedAt(data.updatedAt)

      const payloadKey = JSON.stringify({
        s: data.stats,
        c: data.charts,
        r: data.recent.map((x) => ({ id: x.id, paidAt: x.paidAt, amount: x.amount })),
      })
      if (payloadKey !== lastPayloadHashRef.current) {
        lastPayloadHashRef.current = payloadKey
        setUpdatedPulse(true)
        window.setTimeout(() => setUpdatedPulse(false), 700)
      }
    } catch {
      setError('Erro ao conectar com o servidor')
    } finally {
      setLoading(false)
      if (!silent) setRefreshing(false)
    }
  }

  useEffect(() => {
    void fetchDashboard()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (loading) return
    void fetchDashboard()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildQuery])

  const lineChartData = {
    labels: chartData.map((d) => d.label),
    datasets: [
      {
        label: 'Arrecadação (R$)',
        data: chartData.map((d) => Number((d.value / 100).toFixed(2))),
        borderColor: 'rgba(46, 102, 209, 0.92)',
        backgroundColor: 'rgba(46, 102, 209, 0.10)',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
      },
    ],
  }

  const barChartData = {
    labels: ['Pago', 'Pendente'],
    datasets: [
      {
        label: 'Valor',
        data: [Number((stats.totalRecebido / 100).toFixed(2)), Number((stats.totalPendente / 100).toFixed(2))],
        backgroundColor: ['rgba(46, 102, 209, 0.92)', 'rgba(212, 175, 55, 0.92)'],
        borderColor: ['rgba(46, 102, 209, 0.92)', 'rgba(212, 175, 55, 0.92)'],
        borderWidth: 1,
      },
    ],
  }

  const pieChartData = {
    labels: methodData.map((m) => formatPaymentMethod(m.label)),
    datasets: [
      {
        label: 'Arrecadação',
        data: methodData.map((m) => Number((m.value / 100).toFixed(2))),
        backgroundColor: ['rgba(46, 102, 209, 0.86)', 'rgba(212, 175, 55, 0.86)', 'rgba(107, 43, 122, 0.86)'],
        borderColor: ['rgba(46, 102, 209, 0.92)', 'rgba(212, 175, 55, 0.92)', 'rgba(107, 43, 122, 0.92)'],
        borderWidth: 1,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      title: {
        display: true,
        text: 'Gráfico de Arrecadação',
      },
    },
  }

  if (loading) {
    return <div className="text-center py-8 text-[color:rgba(251,247,239,0.72)]">Carregando dados...</div>
  }

  return (
    <div className="space-y-8">
      <Card className="parchment ">
        <CardContent className="p-4">
          <div className="grid gap-3 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Início (competência)</div>
              <input
                type="month"
                value={startMonth}
                onChange={(e) => setStartMonth(e.target.value)}
                className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
              />
            </div>
            <div className="lg:col-span-2">
              <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Fim (competência)</div>
              <input
                type="month"
                value={endMonth}
                onChange={(e) => setEndMonth(e.target.value)}
                className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
              />
            </div>
            <div className="lg:col-span-1">
              <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Status</div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
              >
                <option value="all">Todos</option>
                <option value="paid">Pago</option>
                <option value="pending">Pendente</option>
              </select>
            </div>
            <div className="lg:col-span-1">
              <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Método</div>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value as any)}
                className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
              >
                <option value="all">Todos</option>
                <option value="PIX">PIX</option>
                <option value="CASH">Dinheiro</option>
                <option value="CARD">Cartão</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-[color:var(--catholic-ink-soft)]">
              {lastUpdatedAt ? (
                <span className={updatedPulse ? 'font-semibold text-[color:var(--catholic-ink)]' : undefined}>
                  Atualizado às {new Date(lastUpdatedAt).toLocaleTimeString('pt-BR')}
                </span>
              ) : (
                'Atualização pendente'
              )}
            </div>
            <div className="flex items-center gap-2">
              <ShadButton
                size="sm"
                variant="ghost"
                onClick={() => {
                  setStatusFilter('all')
                  setMethodFilter('all')
                }}
              >
                Limpar filtros
              </ShadButton>
              <ShadButton size="sm" variant="default" onClick={() => fetchDashboard()} disabled={refreshing}>
                {refreshing ? 'Atualizando…' : 'Atualizar agora'}
              </ShadButton>
            </div>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <div className="rounded-2xl border border-[color:rgba(175,55,55,0.25)] bg-[color:rgba(175,55,55,0.10)] p-4 text-[color:rgba(26,28,34,0.92)]">
          {error}
        </div>
      ) : null}

      {/* Cards de Estatísticas */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="parchment ">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm text-[color:var(--catholic-ink-soft)]">Total recebido</div>
                <div className="mt-2 text-3xl font-title text-[color:var(--catholic-ink)]">
                  {currencyBRLFromCents(stats.totalRecebido)}
                </div>
              </div>
              <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.92)] text-[color:rgba(46,102,209,0.92)]">
                <Icon name="dove" className="w-5 h-5 icon-glow" />
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="text-sm text-[color:var(--catholic-ink-soft)]">Arrecadação consolidada</div>
          </CardContent>
        </Card>

        <Card className="parchment ">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm text-[color:var(--catholic-ink-soft)]">Total pendente</div>
                <div className="mt-2 text-3xl font-title text-[color:var(--catholic-ink)]">
                  {currencyBRLFromCents(stats.totalPendente)}
                </div>
              </div>
              <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.92)] text-[color:var(--catholic-gold)]">
                <Icon name="chalice" className="w-5 h-5 icon-glow" />
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="text-sm text-[color:var(--catholic-ink-soft)]">Valores a confirmar</div>
          </CardContent>
        </Card>

        <Card className="parchment ">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm text-[color:var(--catholic-ink-soft)]">Dizimistas</div>
                <div className="mt-2 text-3xl font-title text-[color:var(--catholic-ink)]">{stats.totalDizimistas}</div>
              </div>
              <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.92)] text-[color:var(--catholic-gold)]">
                <Icon name="rosary" className="w-5 h-5 icon-glow" />
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="text-sm text-[color:var(--catholic-ink-soft)]">Base ativa no sistema</div>
          </CardContent>
        </Card>

        <Card className="parchment ">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm text-[color:var(--catholic-ink-soft)]">Taxa de pagamento</div>
                <div className="mt-2 text-3xl font-title text-[color:var(--catholic-ink)]">{stats.percentualPagamento}%</div>
              </div>
              <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.92)] text-[color:rgba(107,43,122,0.92)]">
                <Icon name="cross" className="w-5 h-5 icon-glow" />
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="text-sm text-[color:var(--catholic-ink-soft)]">Proporção pago x pendente</div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="parchment ">
          <CardHeader>
            <div className="font-title text-2xl text-[color:var(--catholic-ink)]">Arrecadação mensal</div>
            <div className="text-sm text-[color:var(--catholic-ink-soft)] mt-1">Tendência nos últimos meses</div>
          </CardHeader>
          <CardContent className="pt-4">
            <Line data={lineChartData} options={chartOptions} />
          </CardContent>
        </Card>

        <Card className="parchment ">
          <CardHeader>
            <div className="font-title text-2xl text-[color:var(--catholic-ink)]">Pago x pendente</div>
            <div className="text-sm text-[color:var(--catholic-ink-soft)] mt-1">Visão rápida do equilíbrio</div>
          </CardHeader>
          <CardContent className="pt-4">
            <Bar data={barChartData} options={chartOptions} />
          </CardContent>
        </Card>

        <Card className="parchment ">
          <CardHeader>
            <div className="font-title text-2xl text-[color:var(--catholic-ink)]">Métodos de pagamento</div>
            <div className="text-sm text-[color:var(--catholic-ink-soft)] mt-1">Distribuição do recebido</div>
          </CardHeader>
          <CardContent className="pt-4">
            <Pie data={pieChartData} options={chartOptions} />
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Últimas Transações */}
      <Card className="parchment ">
        <CardHeader>
          <div className="font-title text-2xl text-[color:var(--catholic-ink)]">Últimas transações</div>
          <div className="text-sm text-[color:var(--catholic-ink-soft)] mt-1">Últimos pagamentos registrados</div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="overflow-x-auto">
            <table className="min-w-[860px] w-full text-sm text-left">
              <thead>
                <tr className="text-[color:var(--catholic-ink-soft)]">
                  <th className="px-3 py-3 font-semibold">Data</th>
                  <th className="px-3 py-3 font-semibold">Dizimista</th>
                  <th className="px-3 py-3 font-semibold">Mês</th>
                  <th className="px-3 py-3 font-semibold">Método</th>
                  <th className="px-3 py-3 font-semibold text-right">Valor</th>
                  <th className="px-3 py-3 font-semibold text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.length > 0 ? (
                  recent.map((row) => {
                    const dateLabel = row.paidAt ? new Date(row.paidAt).toLocaleString('pt-BR') : '-'
                    const monthLabel = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(
                      new Date(row.year, row.month - 1, 1),
                    )
                    return (
                      <tr
                        key={row.id}
                        className="border-t border-[color:rgba(26,28,34,0.10)] hover:bg-[color:rgba(26,28,34,0.04)] transition"
                      >
                        <td className="px-3 py-4 text-[color:var(--catholic-ink)]">{dateLabel}</td>
                        <td className="px-3 py-4 text-[color:var(--catholic-ink)]">{row.userName}</td>
                        <td className="px-3 py-4 text-[color:var(--catholic-ink)]">
                          {monthLabel.charAt(0).toUpperCase()}
                          {monthLabel.slice(1)} {row.year}
                        </td>
                        <td className="px-3 py-4 text-[color:var(--catholic-ink)]">{formatPaymentMethod(row.paymentMethod)}</td>
                        <td className="px-3 py-4 text-right font-semibold text-[color:var(--catholic-ink)]">
                          {currencyBRLFromCents(row.amount)}
                        </td>
                        <td className="px-3 py-4 text-center">
                          <span
                            className={[
                              'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1',
                              'bg-[color:rgba(46,102,209,0.10)] text-[color:rgba(18,44,120,0.92)] ring-[color:rgba(46,102,209,0.30)]',
                            ].join(' ')}
                          >
                            Pago
                          </span>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-[color:var(--catholic-ink-soft)]">
                      Nenhuma transação encontrada para o período selecionado
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
