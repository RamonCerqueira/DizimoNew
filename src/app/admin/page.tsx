'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'

import Dashboard from '@/components/Dashboard'
import { siteConfig } from '@/config/site'
import { Icon } from '@/components/ui/atoms/Icon'
import { ShimmerButton } from '@/components/ui/magicui/shimmer-button'
import { Button as ShadButton } from '@/components/ui/shadcn/button'
import { Card, CardContent, CardHeader } from '@/components/ui/shadcn/card'
import { Modal } from '@/components/ui/organisms/Modal'

interface Parcel {
  id: number
  userId: number
  month: number
  monthName: string
  year: number
  amount: number
  amountFormatted: string
  status: string
  paidAt?: string | null
  paymentMethod?: 'CASH' | 'CARD' | 'PIX' | null
  user: {
    id: number
    name: string
    email: string
    phone?: string
  }
}

type StatusFilter = 'all' | 'pending' | 'paid'
type AdminTab = 'dashboard' | 'reports' | 'parcels' | 'users' | 'messages'
type AdminRole = 'admin' | 'conference'

function decodeJwtPayload(token: string): { id?: unknown; email?: unknown; role?: unknown } | null {
  try {
    const payloadPart = token.split('.')[1]
    if (!payloadPart) return null
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    const json = atob(padded)
    const parsed = JSON.parse(json) as any
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function parseAdminRole(value: unknown): AdminRole | null {
  if (value === 'admin' || value === 'conference') return value
  return null
}

interface AdminUser {
  id: number
  name: string
  email: string
  phone: string | null
  role: string
  active: boolean
  createdAt: string
  updatedAt: string
}

interface AdminMessage {
  id: number
  subject: string
  body: string
  status: string
  scheduledAt: string | null
  sentAt: string | null
  createdAt: string
  updatedAt: string
  notificationCount: number
}

export default function AdminDashboard() {
  const router = useRouter()
  const [parcels, setParcels] = useState<Parcel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [confirmingId, setConfirmingId] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard')
  const [generating, setGenerating] = useState<string | null>(null)
  const [paymentMethodByParcelId, setPaymentMethodByParcelId] = useState<Record<number, 'CASH' | 'CARD' | 'PIX'>>({})
  const [reportPeriodStart, setReportPeriodStart] = useState('')
  const [reportPeriodEnd, setReportPeriodEnd] = useState('')
  const [reportUserId, setReportUserId] = useState('')
  const [reportMonthlyMonth, setReportMonthlyMonth] = useState('')
  const [reportMonthlyYear, setReportMonthlyYear] = useState('')
  const [reportAnnualYear, setReportAnnualYear] = useState('')
  const [currentRole, setCurrentRole] = useState<AdminRole | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [usersLoading, setUsersLoading] = useState(false)
  const [creatingUser, setCreatingUser] = useState(false)
  const [newUserName, setNewUserName] = useState('')
  const [newUserEmail, setNewUserEmail] = useState('')
  const [newUserPhone, setNewUserPhone] = useState('')
  const [newUserPassword, setNewUserPassword] = useState('')
  const [newUserRole, setNewUserRole] = useState<'user' | 'admin' | 'conference'>('user')
  const [newUserActive, setNewUserActive] = useState(true)
  const [userModalOpen, setUserModalOpen] = useState(false)
  const [userModalMode, setUserModalMode] = useState<'edit' | 'password' | 'delete'>('edit')
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null)
  const [editUserName, setEditUserName] = useState('')
  const [editUserEmail, setEditUserEmail] = useState('')
  const [editUserPhone, setEditUserPhone] = useState('')
  const [editUserRole, setEditUserRole] = useState<'user' | 'admin' | 'conference'>('user')
  const [editUserActive, setEditUserActive] = useState(true)
  const [editUserPassword, setEditUserPassword] = useState('')
  const [savingUser, setSavingUser] = useState(false)

  const [messages, setMessages] = useState<AdminMessage[]>([])
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [creatingMessage, setCreatingMessage] = useState(false)
  const [dispatchingMessages, setDispatchingMessages] = useState(false)
  const [messageSubject, setMessageSubject] = useState('')
  const [messageBody, setMessageBody] = useState('')
  const [messageAudienceType, setMessageAudienceType] = useState<'all' | 'role' | 'ids'>('all')
  const [messageAudienceRole, setMessageAudienceRole] = useState<'user' | 'conference' | 'admin'>('user')
  const [messageRecipientIds, setMessageRecipientIds] = useState('')
  const [messageScheduledAt, setMessageScheduledAt] = useState('')
  const [messageSendNow, setMessageSendNow] = useState(false)

  const formatPaymentMethod = (method: Parcel['paymentMethod']) => {
    if (method === 'CASH') return 'Dinheiro'
    if (method === 'CARD') return 'Cartão'
    if (method === 'PIX') return 'PIX'
    return '-'
  }

  const tabs = useMemo(
    () => [
      { id: 'dashboard' as const, label: 'Dashboard' },
      { id: 'reports' as const, label: 'Relatórios' },
      { id: 'parcels' as const, label: 'Parcelas' },
      ...(currentRole === 'admin'
        ? [
            { id: 'users' as const, label: 'Usuários' },
            { id: 'messages' as const, label: 'Mensagens' },
          ]
        : []),
    ],
    [currentRole],
  )

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/admin/login')
      return
    }

    const decoded = decodeJwtPayload(token)
    const role = parseAdminRole(decoded?.role)
    if (!role) {
      localStorage.removeItem('token')
      router.push('/admin/login?forbidden=1')
      return
    }

    setCurrentRole(role)
    void fetchParcels(token)
  }, [router])

  const fetchParcels = async (token: string) => {
    setError('')
    try {
      const response = await fetch('/api/admin/parcels', {
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao buscar parcelas'
        setError(message)
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem('token')
          router.push('/admin/login?forbidden=1')
        }
        return
      }

      setParcels(Array.isArray(data) ? data : [])
    } catch {
      setError('Erro ao carregar parcelas')
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmPayment = async (parcelId: number) => {
    const token = localStorage.getItem('token')
    if (!token) return
    if (currentRole !== 'admin') {
      setError('Apenas administradores podem confirmar pagamentos')
      return
    }

    const paymentMethod = paymentMethodByParcelId[parcelId] ?? 'PIX'

    setConfirmingId(parcelId)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/admin/parcels/confirm', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ parcelId, paymentMethod }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao confirmar pagamento'
        setError(message)
        return
      }

      await fetchParcels(token)
    } catch {
      setError('Erro ao confirmar pagamento')
    } finally {
      setConfirmingId(null)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    router.push('/admin/login')
  }

  const fetchUsers = async (token: string) => {
    setUsersLoading(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao buscar usuários'
        setError(message)
        return
      }

      setUsers(Array.isArray(data) ? data : [])
    } catch {
      setError('Erro ao carregar usuários')
    } finally {
      setUsersLoading(false)
    }
  }

  const handleCreateUser = async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    if (currentRole !== 'admin') {
      setError('Apenas administradores podem cadastrar usuários')
      return
    }

    const name = newUserName.trim()
    const email = newUserEmail.trim().toLowerCase()
    const phone = newUserPhone.trim()
    const password = newUserPassword

    if (!name || !email || !password) {
      setError('Preencha nome, email e senha')
      return
    }

    setCreatingUser(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          email,
          phone: phone || null,
          password,
          role: newUserRole,
          active: newUserActive,
        }),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao criar usuário'
        setError(message)
        return
      }

      setNewUserPassword('')
      await fetchUsers(token)
    } catch {
      setError('Erro ao criar usuário')
    } finally {
      setCreatingUser(false)
    }
  }

  const openUserModal = (user: AdminUser, mode: 'edit' | 'password' | 'delete') => {
    setSelectedUser(user)
    setUserModalMode(mode)
    setEditUserName(user.name)
    setEditUserEmail(user.email)
    setEditUserPhone(user.phone ?? '')
    setEditUserRole((user.role === 'admin' || user.role === 'conference') ? (user.role as any) : 'user')
    setEditUserActive(user.active)
    setEditUserPassword('')
    setUserModalOpen(true)
  }

  const handleUpdateUser = async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    if (!selectedUser) return
    if (currentRole !== 'admin') return

    const name = editUserName.trim()
    const email = editUserEmail.trim().toLowerCase()
    const phone = editUserPhone.trim()

    if (!name || !email) {
      setError('Preencha nome e email')
      return
    }

    setSavingUser(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(`/api/admin/users/${selectedUser.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          email,
          phone: phone || null,
          role: editUserRole,
          active: editUserActive,
        }),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao atualizar usuário'
        setError(message)
        return
      }

      setUserModalOpen(false)
      await fetchUsers(token)
    } catch {
      setError('Erro ao atualizar usuário')
    } finally {
      setSavingUser(false)
    }
  }

  const handleAdminResetPassword = async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    if (!selectedUser) return
    if (currentRole !== 'admin') return

    if (!editUserPassword || editUserPassword.length < 8) {
      setError('A senha deve ter pelo menos 8 caracteres')
      return
    }

    setSavingUser(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(`/api/admin/users/${selectedUser.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password: editUserPassword }),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao alterar senha'
        setError(message)
        return
      }

      setUserModalOpen(false)
      await fetchUsers(token)
    } catch {
      setError('Erro ao alterar senha')
    } finally {
      setSavingUser(false)
    }
  }

  const handleDeleteUser = async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    if (!selectedUser) return
    if (currentRole !== 'admin') return

    setSavingUser(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch(`/api/admin/users/${selectedUser.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao excluir usuário'
        setError(message)
        return
      }

      setUserModalOpen(false)
      await fetchUsers(token)
    } catch {
      setError('Erro ao excluir usuário')
    } finally {
      setSavingUser(false)
    }
  }

  const fetchMessages = async (token: string) => {
    setMessagesLoading(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/admin/messages', {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao buscar mensagens'
        setError(message)
        return
      }
      setMessages(Array.isArray(data) ? data : [])
    } catch {
      setError('Erro ao carregar mensagens')
    } finally {
      setMessagesLoading(false)
    }
  }

  const handleCreateMessage = async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    if (currentRole !== 'admin') return

    const subject = messageSubject.trim()
    const body = messageBody.trim()
    if (!subject || !body) {
      setError('Preencha assunto e mensagem')
      return
    }

    const recipientIds = messageRecipientIds
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0)

    let scheduledIso: string | null = null
    if (messageScheduledAt) {
      const d = new Date(messageScheduledAt)
      if (!Number.isNaN(d.getTime())) scheduledIso = d.toISOString()
    }

    setCreatingMessage(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/admin/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject,
          body,
          audienceType: messageAudienceType,
          audienceRole: messageAudienceType === 'role' ? messageAudienceRole : undefined,
          recipientIds: messageAudienceType === 'ids' ? recipientIds : undefined,
          scheduledAt: !messageSendNow ? scheduledIso : undefined,
          sendNow: messageSendNow,
        }),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao criar mensagem'
        setError(message)
        return
      }

      setMessageSubject('')
      setMessageBody('')
      setMessageRecipientIds('')
      setMessageScheduledAt('')
      setMessageSendNow(false)
      await fetchMessages(token)
    } catch {
      setError('Erro ao criar mensagem')
    } finally {
      setCreatingMessage(false)
    }
  }

  const handleDispatchMessages = async () => {
    const token = localStorage.getItem('token')
    if (!token) return
    if (currentRole !== 'admin') return

    setDispatchingMessages(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/admin/messages/dispatch', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao despachar mensagens'
        setError(message)
        return
      }
      const dispatched = typeof data?.dispatchedMessages === 'number' ? data.dispatchedMessages : 0
      const created = typeof data?.createdNotifications === 'number' ? data.createdNotifications : 0
      setNotice(dispatched > 0 ? `Mensagens despachadas: ${dispatched} • Avisos criados: ${created}` : 'Nenhuma mensagem pendente para enviar')
      await fetchMessages(token)
    } catch {
      setError('Erro ao despachar mensagens')
    } finally {
      setDispatchingMessages(false)
    }
  }

  useEffect(() => {
    if (activeTab !== 'users') return
    if (currentRole !== 'admin') return
    const token = localStorage.getItem('token')
    if (!token) return
    void fetchUsers(token)
  }, [activeTab, currentRole])

  useEffect(() => {
    if (activeTab !== 'messages') return
    if (currentRole !== 'admin') return
    const token = localStorage.getItem('token')
    if (!token) return
    void fetchMessages(token)
  }, [activeTab, currentRole])

  const handleGenerateReport = async (type: string) => {
    const token = localStorage.getItem('token')
    if (!token) return

    setGenerating(type)
    setError('')
    try {
      const now = new Date()
      const defaultYear = String(now.getFullYear())
      const defaultMonth = String(now.getMonth() + 1)

      const payload: Record<string, unknown> = { type }

      if (type === 'period') {
        const start = reportPeriodStart || `${defaultYear}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
        const end = reportPeriodEnd || now.toISOString().slice(0, 10)
        payload.startDate = start
        payload.endDate = end
      }

      if (type === 'user') {
        const parsed = Number(reportUserId)
        if (!Number.isInteger(parsed) || parsed <= 0) {
          setError('Informe um ID de dizimista válido para gerar este relatório')
          return
        }
        payload.userId = parsed
      }

      if (type === 'monthly') {
        const month = Number(reportMonthlyMonth || defaultMonth)
        const year = Number(reportMonthlyYear || defaultYear)
        if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000) {
          setError('Informe mês e ano válidos para gerar este relatório')
          return
        }
        payload.month = month
        payload.year = year
      }

      if (type === 'annual') {
        const year = Number(reportAnnualYear || defaultYear)
        if (!Number.isInteger(year) || year < 2000) {
          setError('Informe um ano válido para gerar este relatório')
          return
        }
        payload.year = year
      }

      const response = await fetch('/api/reports/pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        const message = typeof data?.message === 'string' ? data.message : 'Erro ao gerar relatório'
        setError(message)
        return
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `relatorio-${type}-${Date.now()}.pdf`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch {
      setError('Erro ao gerar relatório')
    } finally {
      setGenerating(null)
    }
  }

  const filteredParcels = parcels.filter((p) => {
    if (statusFilter === 'all') return true
    return p.status === statusFilter
  })

  const totalParcels = parcels.length
  const openParcels = parcels.filter((p) => p.status === 'pending').length
  const paidParcels = parcels.filter((p) => p.status === 'paid').length
  const totalPending = parcels.filter((p) => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0)

  if (loading) {
    return (
      <div className="min-h-screen stone">
        <header className="catholic-vitrail mb-5">
          <div className="nav-shell">
            <div className="container mx-auto px-4 py-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[color:rgba(251,247,239,0.1)] border border-[color:rgba(212,175,55,0.35)] flex items-center justify-center text-[color:var(--catholic-gold)]">
                  <Icon name="chalice" className="w-6 h-6 icon-glow" />
                </div>
                <div>
                  <div className="font-title text-2xl text-[color:var(--catholic-ivory)] leading-tight">Painel Administrativo</div>
                  <div className="text-sm text-[color:rgba(251,247,239,0.72)]">{siteConfig.parishName}</div>
                </div>
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-10">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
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

  return (
    <div className="min-h-screen stone">
      <header className="catholic-vitrail mb-5">
        <div className="nav-shell">
          <div className="container mx-auto px-4 py-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[color:rgba(251,247,239,0.1)] border border-[color:rgba(212,175,55,0.35)] flex items-center justify-center text-[color:var(--catholic-gold)]">
                <Icon name="chalice" className="w-6 h-6 icon-glow" />
              </div>
              <div>
                <div className="font-title text-2xl text-[color:var(--catholic-ivory)] leading-tight">Painel Administrativo</div>
                <div className="text-sm text-[color:rgba(251,247,239,0.72)]">{siteConfig.parishName}</div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ShadButton size="sm" variant="ghost" onClick={() => router.push('/')}>
                Voltar
              </ShadButton>
              <ShimmerButton className="h-10 px-4" onClick={handleLogout}>
                Sair
              </ShimmerButton>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-10">
        {notice ? (
          <div className="mb-6 rounded-2xl border border-[color:rgba(16,185,129,0.25)] bg-[color:rgba(16,185,129,0.10)] p-4 text-[color:rgba(251,247,239,0.88)]">
            {notice}
          </div>
        ) : null}
        {error ? (
          <div className="mb-6 rounded-2xl border border-[color:rgba(175,55,55,0.25)] bg-[color:rgba(175,55,55,0.10)] p-4 text-[color:rgba(251,247,239,0.88)]">
            {error}
          </div>
        ) : null}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="parchment ">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-[color:var(--catholic-ink-soft)]">Total de parcelas</div>
                  <div className="mt-2 text-4xl font-title text-[color:var(--catholic-ink)]">{totalParcels}</div>
                </div>
                <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.92)] text-[color:var(--catholic-gold)]">
                  <Icon name="cross" className="w-5 h-5 icon-glow" />
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="text-sm text-[color:var(--catholic-ink-soft)]">Cobranças geradas</div>
            </CardContent>
          </Card>

          <Card className="parchment ">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-[color:var(--catholic-ink-soft)]">Pendentes</div>
                  <div className="mt-2 text-4xl font-title text-[color:var(--catholic-ink)]">{openParcels}</div>
                </div>
                <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.92)] text-[color:var(--catholic-gold)]">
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
                <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.92)] text-[color:rgba(46,102,209,0.92)]">
                  <Icon name="dove" className="w-5 h-5 icon-glow" />
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="text-sm text-[color:var(--catholic-ink-soft)]">Confirmadas no sistema</div>
            </CardContent>
          </Card>

          <Card className="parchment ">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-[color:var(--catholic-ink-soft)]">Ações rápidas</div>
                  <div className="mt-2 text-2xl font-title text-[color:var(--catholic-ink)]">Relatórios</div>
                </div>
                <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.92)] text-[color:rgba(107,43,122,0.92)]">
                  <Icon name="rosary" className="w-5 h-5 icon-glow" />
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <ShadButton size="sm" variant="default" onClick={() => setActiveTab('reports')}>
                Abrir relatórios
              </ShadButton>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          <Card className="stone ">
            <CardContent className="p-4">
              <div className="flex flex-wrap gap-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={[
                      'px-4 py-2 rounded-full text-sm font-semibold transition border',
                      'hover:-translate-y-0.5 active:translate-y-0 active:opacity-90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[color:var(--catholic-focus)]',
                      tab.id === activeTab
                        ? 'bg-[color:rgba(251,247,239,0.12)] text-[color:rgba(251,247,239,0.96)] border-[color:rgba(212,175,55,0.38)]'
                        : 'bg-[color:rgba(251,247,239,0.06)] text-[color:rgba(251,247,239,0.82)] border-[color:rgba(251,247,239,0.12)] hover:bg-[color:rgba(251,247,239,0.10)]',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8">
          {activeTab === 'dashboard' ? <Dashboard /> : null}

          {activeTab === 'reports' ? (
            <Card className="parchment ">
              <CardHeader>
                <div className="uppercase tracking-[0.22em] text-xs text-[color:var(--catholic-ink-soft)]">PDF</div>
                <div className="font-title text-2xl text-[color:var(--catholic-ink)] mt-2">Gerar relatórios</div>
                <div className="text-sm text-[color:var(--catholic-ink-soft)] mt-1">Baixe rapidamente em PDF</div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="grid gap-3 lg:grid-cols-4">
                  <div className="rounded-2xl border border-[color:rgba(26,28,34,0.10)] bg-white/70 p-4">
                    <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Período</div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={reportPeriodStart}
                        onChange={(e) => setReportPeriodStart(e.target.value)}
                        className="h-9 rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                      />
                      <input
                        type="date"
                        value={reportPeriodEnd}
                        onChange={(e) => setReportPeriodEnd(e.target.value)}
                        className="h-9 rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[color:rgba(26,28,34,0.10)] bg-white/70 p-4">
                    <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Dizimista</div>
                    <div className="mt-2">
                      <input
                        type="number"
                        min={1}
                        value={reportUserId}
                        onChange={(e) => setReportUserId(e.target.value)}
                        placeholder="ID do dizimista"
                        className="h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[color:rgba(26,28,34,0.10)] bg-white/70 p-4">
                    <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Mensal</div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={reportMonthlyMonth}
                        onChange={(e) => setReportMonthlyMonth(e.target.value)}
                        placeholder="Mês"
                        className="h-9 rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                      />
                      <input
                        type="number"
                        min={2000}
                        value={reportMonthlyYear}
                        onChange={(e) => setReportMonthlyYear(e.target.value)}
                        placeholder="Ano"
                        className="h-9 rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[color:rgba(26,28,34,0.10)] bg-white/70 p-4">
                    <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Anual</div>
                    <div className="mt-2">
                      <input
                        type="number"
                        min={2000}
                        value={reportAnnualYear}
                        onChange={(e) => setReportAnnualYear(e.target.value)}
                        placeholder="Ano"
                        className="h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mt-4">
                  {[
                    { id: 'period', label: 'Relatório por Período' },
                    { id: 'user', label: 'Relatório por Dizimista' },
                    { id: 'monthly', label: 'Relatório Mensal' },
                    { id: 'annual', label: 'Relatório Anual' },
                    { id: 'comparison', label: 'Relatório Comparativo' },
                  ].map((r) => (
                    <ShimmerButton
                      key={r.id}
                      onClick={() => handleGenerateReport(r.id)}
                      disabled={Boolean(generating)}
                      className="h-12 justify-center"
                    >
                      {generating === r.id ? 'Gerando…' : r.label}
                    </ShimmerButton>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {activeTab === 'parcels' ? (
            <Card className="parchment ">
              <CardHeader>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <div className="uppercase tracking-[0.22em] text-xs text-[color:var(--catholic-ink-soft)]">Gestão</div>
                    <div className="font-title text-2xl text-[color:var(--catholic-ink)] mt-2">
                      Parcelas ({filteredParcels.length})
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <ShadButton size="sm" variant={statusFilter === 'all' ? 'default' : 'secondary'} onClick={() => setStatusFilter('all')}>
                      Todas
                    </ShadButton>
                    <ShadButton
                      size="sm"
                      variant={statusFilter === 'pending' ? 'default' : 'secondary'}
                      onClick={() => setStatusFilter('pending')}
                    >
                      Pendentes
                    </ShadButton>
                    <ShadButton size="sm" variant={statusFilter === 'paid' ? 'default' : 'secondary'} onClick={() => setStatusFilter('paid')}>
                      Pagas
                    </ShadButton>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-4">
                {filteredParcels.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-[1040px] w-full text-left">
                      <thead>
                        <tr className="text-sm text-[color:var(--catholic-ink-soft)]">
                          <th className="py-3 px-3 font-semibold">Dizimista</th>
                          <th className="py-3 px-3 font-semibold">Email</th>
                          <th className="py-3 px-3 font-semibold">Mês</th>
                          <th className="py-3 px-3 font-semibold">Ano</th>
                          <th className="py-3 px-3 font-semibold">Valor</th>
                          <th className="py-3 px-3 font-semibold">Status</th>
                          <th className="py-3 px-3 font-semibold">Forma</th>
                          <th className="py-3 px-3 font-semibold">Ação</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredParcels.map((parcel) => (
                          <tr
                            key={parcel.id}
                            className="border-t border-[color:rgba(26,28,34,0.10)] hover:bg-[color:rgba(26,28,34,0.04)] transition"
                          >
                            <td className="py-4 px-3 font-semibold text-[color:var(--catholic-ink)]">{parcel.user.name}</td>
                            <td className="py-4 px-3 text-[color:var(--catholic-ink-soft)]">{parcel.user.email}</td>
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
                            <td className="py-4 px-3">
                              {parcel.status === 'pending' && currentRole === 'admin' ? (
                                <select
                                  className="h-9 rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                                  value={paymentMethodByParcelId[parcel.id] ?? 'PIX'}
                                  onChange={(e) =>
                                    setPaymentMethodByParcelId((prev) => ({
                                      ...prev,
                                      [parcel.id]: e.target.value as 'CASH' | 'CARD' | 'PIX',
                                    }))
                                  }
                                  disabled={confirmingId === parcel.id}
                                >
                                  <option value="PIX">PIX</option>
                                  <option value="CASH">Dinheiro</option>
                                  <option value="CARD">Cartão</option>
                                </select>
                              ) : (
                                <span className="text-sm text-[color:var(--catholic-ink)]">{formatPaymentMethod(parcel.paymentMethod)}</span>
                              )}
                            </td>
                            <td className="py-4 px-3">
                              {parcel.status === 'pending' && currentRole === 'admin' ? (
                                <ShadButton
                                  size="sm"
                                  variant="default"
                                  onClick={() => handleConfirmPayment(parcel.id)}
                                  disabled={confirmingId === parcel.id}
                                >
                                  {confirmingId === parcel.id ? 'Confirmando…' : 'Confirmar'}
                                </ShadButton>
                              ) : parcel.status === 'pending' ? (
                                <span className="text-sm text-[color:var(--catholic-ink-soft)]">Restrito</span>
                              ) : (
                                <span className="text-sm text-[color:var(--catholic-ink-soft)]">Confirmado</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[color:rgba(26,28,34,0.10)] bg-[color:rgba(26,28,34,0.04)] p-6 text-center text-[color:var(--catholic-ink-soft)]">
                    Nenhuma parcela encontrada
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}

          {activeTab === 'users' && currentRole === 'admin' ? (
            <Card className="parchment ">
              <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <div className="uppercase tracking-[0.22em] text-xs text-[color:var(--catholic-ink-soft)]">Admin</div>
                    <div className="font-title text-2xl text-[color:var(--catholic-ink)] mt-2">Usuários</div>
                    <div className="text-sm text-[color:var(--catholic-ink-soft)] mt-1">Cadastrar e gerenciar acessos</div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-6">
                <div className="rounded-2xl border border-[color:rgba(26,28,34,0.10)] bg-white/70 p-4">
                  <div className="grid gap-3 lg:grid-cols-6">
                    <div className="lg:col-span-2">
                      <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Nome</div>
                      <input
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                        placeholder="Nome completo"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Email</div>
                      <input
                        type="email"
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                        className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                        placeholder="email@exemplo.com"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Telefone</div>
                      <input
                        value={newUserPhone}
                        onChange={(e) => setNewUserPhone(e.target.value)}
                        className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                        placeholder="(00) 00000-0000"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Senha</div>
                      <input
                        type="password"
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                        placeholder="••••••••"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Perfil</div>
                      <select
                        value={newUserRole}
                        onChange={(e) => setNewUserRole(e.target.value as any)}
                        className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                      >
                        <option value="user">Dizimista</option>
                        <option value="conference">Conferência</option>
                        <option value="admin">Administrador</option>
                      </select>
                    </div>
                    <div className="lg:col-span-1 flex items-end">
                      <label className="inline-flex items-center gap-2 text-sm text-[color:var(--catholic-ink)]">
                        <input
                          type="checkbox"
                          checked={newUserActive}
                          onChange={(e) => setNewUserActive(e.target.checked)}
                          className="h-4 w-4"
                        />
                        Ativo
                      </label>
                    </div>
                    <div className="lg:col-span-1 flex items-end justify-end">
                      <ShimmerButton className="h-10 px-4" disabled={creatingUser} onClick={handleCreateUser}>
                        {creatingUser ? 'Cadastrando…' : 'Cadastrar'}
                      </ShimmerButton>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[color:rgba(26,28,34,0.10)] bg-[color:rgba(26,28,34,0.04)] p-4">
                  {usersLoading ? (
                    <div className="text-sm text-[color:var(--catholic-ink-soft)]">Carregando usuários…</div>
                  ) : users.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="min-w-[920px] w-full text-left">
                        <thead>
                          <tr className="text-sm text-[color:var(--catholic-ink-soft)]">
                            <th className="py-3 px-3 font-semibold">Nome</th>
                            <th className="py-3 px-3 font-semibold">Email</th>
                            <th className="py-3 px-3 font-semibold">Role</th>
                            <th className="py-3 px-3 font-semibold">Ativo</th>
                            <th className="py-3 px-3 font-semibold">Criado</th>
                            <th className="py-3 px-3 font-semibold">Ações</th>
                          </tr>
                        </thead>
                        <tbody>
                          {users.map((u) => (
                            <tr
                              key={u.id}
                              className="border-t border-[color:rgba(26,28,34,0.10)] hover:bg-[color:rgba(26,28,34,0.04)] transition"
                            >
                              <td className="py-4 px-3 font-semibold text-[color:var(--catholic-ink)]">{u.name}</td>
                              <td className="py-4 px-3 text-[color:var(--catholic-ink-soft)]">{u.email}</td>
                              <td className="py-4 px-3 text-[color:var(--catholic-ink)]">{u.role}</td>
                              <td className="py-4 px-3 text-[color:var(--catholic-ink)]">{u.active ? 'Sim' : 'Não'}</td>
                              <td className="py-4 px-3 text-[color:var(--catholic-ink-soft)]">
                                {new Date(u.createdAt).toLocaleDateString('pt-BR')}
                              </td>
                              <td className="py-4 px-3">
                                <div className="flex items-center gap-2">
                                  <ShadButton size="sm" variant="ghost" onClick={() => openUserModal(u, 'edit')}>
                                    Editar
                                  </ShadButton>
                                  <ShadButton size="sm" variant="ghost" onClick={() => openUserModal(u, 'password')}>
                                    Senha
                                  </ShadButton>
                                  <ShadButton size="sm" variant="ghost" onClick={() => openUserModal(u, 'delete')}>
                                    Excluir
                                  </ShadButton>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-sm text-center text-[color:var(--catholic-ink-soft)]">Nenhum usuário encontrado</div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {activeTab === 'messages' && currentRole === 'admin' ? (
            <Card className="parchment ">
              <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                  <div>
                    <div className="uppercase tracking-[0.22em] text-xs text-[color:var(--catholic-ink-soft)]">Admin</div>
                    <div className="font-title text-2xl text-[color:var(--catholic-ink)] mt-2">Mensagens</div>
                    <div className="text-sm text-[color:var(--catholic-ink-soft)] mt-1">Criar avisos e programar envios</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShimmerButton className="h-10 px-4" disabled={dispatchingMessages} onClick={handleDispatchMessages}>
                      {dispatchingMessages ? 'Enviando…' : 'Despachar envios'}
                    </ShimmerButton>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-6">
                <div className="rounded-2xl border border-[color:rgba(26,28,34,0.10)] bg-white/70 p-4">
                  <div className="grid gap-3 lg:grid-cols-6">
                    <div className="lg:col-span-2">
                      <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Assunto</div>
                      <input
                        value={messageSubject}
                        onChange={(e) => setMessageSubject(e.target.value)}
                        className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                        placeholder="Ex.: Aviso importante"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Audiência</div>
                      <select
                        value={messageAudienceType}
                        onChange={(e) => setMessageAudienceType(e.target.value as any)}
                        className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                      >
                        <option value="all">Todos os dizimistas</option>
                        <option value="role">Por perfil</option>
                        <option value="ids">IDs específicos</option>
                      </select>
                    </div>
                    <div className="lg:col-span-2">
                      <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Agendamento</div>
                      <input
                        type="datetime-local"
                        value={messageScheduledAt}
                        onChange={(e) => setMessageScheduledAt(e.target.value)}
                        disabled={messageSendNow}
                        className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)] disabled:opacity-70"
                      />
                    </div>

                    {messageAudienceType === 'role' ? (
                      <div className="lg:col-span-2">
                        <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Perfil</div>
                        <select
                          value={messageAudienceRole}
                          onChange={(e) => setMessageAudienceRole(e.target.value as any)}
                          className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                        >
                          <option value="user">Dizimista</option>
                          <option value="conference">Conferência</option>
                          <option value="admin">Administrador</option>
                        </select>
                      </div>
                    ) : null}

                    {messageAudienceType === 'ids' ? (
                      <div className="lg:col-span-4">
                        <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Destinatários (IDs)</div>
                        <input
                          value={messageRecipientIds}
                          onChange={(e) => setMessageRecipientIds(e.target.value)}
                          className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                          placeholder="Ex.: 12, 15, 80"
                        />
                      </div>
                    ) : null}

                    <div className="lg:col-span-2 flex items-end">
                      <label className="inline-flex items-center gap-2 text-sm text-[color:var(--catholic-ink)]">
                        <input
                          type="checkbox"
                          checked={messageSendNow}
                          onChange={(e) => setMessageSendNow(e.target.checked)}
                          className="h-4 w-4"
                        />
                        Enviar agora
                      </label>
                    </div>
                    <div className="lg:col-span-6">
                      <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Mensagem</div>
                      <textarea
                        value={messageBody}
                        onChange={(e) => setMessageBody(e.target.value)}
                        rows={4}
                        className="mt-2 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 py-2 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                        placeholder="Escreva a mensagem..."
                      />
                    </div>
                    <div className="lg:col-span-6 flex items-center justify-end">
                      <ShimmerButton className="h-10 px-4" disabled={creatingMessage} onClick={handleCreateMessage}>
                        {creatingMessage ? 'Salvando…' : messageSendNow || messageScheduledAt ? 'Programar' : 'Salvar rascunho'}
                      </ShimmerButton>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[color:rgba(26,28,34,0.10)] bg-[color:rgba(26,28,34,0.04)] p-4">
                  {messagesLoading ? (
                    <div className="text-sm text-[color:var(--catholic-ink-soft)]">Carregando mensagens…</div>
                  ) : messages.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="min-w-[920px] w-full text-left">
                        <thead>
                          <tr className="text-sm text-[color:var(--catholic-ink-soft)]">
                            <th className="py-3 px-3 font-semibold">Assunto</th>
                            <th className="py-3 px-3 font-semibold">Status</th>
                            <th className="py-3 px-3 font-semibold">Agendado</th>
                            <th className="py-3 px-3 font-semibold">Enviado</th>
                            <th className="py-3 px-3 font-semibold">Avisos</th>
                          </tr>
                        </thead>
                        <tbody>
                          {messages.map((m) => (
                            <tr
                              key={m.id}
                              className="border-t border-[color:rgba(26,28,34,0.10)] hover:bg-[color:rgba(26,28,34,0.04)] transition"
                            >
                              <td className="py-4 px-3 font-semibold text-[color:var(--catholic-ink)]">{m.subject}</td>
                              <td className="py-4 px-3 text-[color:var(--catholic-ink)]">{m.status}</td>
                              <td className="py-4 px-3 text-[color:var(--catholic-ink-soft)]">
                                {m.scheduledAt ? new Date(m.scheduledAt).toLocaleString('pt-BR') : '-'}
                              </td>
                              <td className="py-4 px-3 text-[color:var(--catholic-ink-soft)]">
                                {m.sentAt ? new Date(m.sentAt).toLocaleString('pt-BR') : '-'}
                              </td>
                              <td className="py-4 px-3 text-[color:var(--catholic-ink)]">{m.notificationCount}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-sm text-center text-[color:var(--catholic-ink-soft)]">Nenhuma mensagem ainda</div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="mt-10 text-center text-sm text-[color:rgba(251,247,239,0.70)]">
          © {siteConfig.year} {siteConfig.parishName} — Pastoral do Dízimo
        </div>
      </main>

      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        labelledBy="user-modal-title"
      >
        <div className="w-full max-w-lg rounded-2xl parchment p-6">
          <div id="user-modal-title" className="font-title text-2xl text-[color:var(--catholic-ink)]">
            {userModalMode === 'edit'
              ? 'Editar usuário'
              : userModalMode === 'password'
                ? 'Alterar senha'
                : 'Excluir usuário'}
          </div>

          {selectedUser ? (
            <div className="mt-4 space-y-4">
              {userModalMode === 'edit' ? (
                <>
                  <div>
                    <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Nome</div>
                    <input
                      value={editUserName}
                      onChange={(e) => setEditUserName(e.target.value)}
                      className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                    />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Email</div>
                    <input
                      type="email"
                      value={editUserEmail}
                      onChange={(e) => setEditUserEmail(e.target.value)}
                      className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                    />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Telefone</div>
                    <input
                      value={editUserPhone}
                      onChange={(e) => setEditUserPhone(e.target.value)}
                      className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Perfil</div>
                      <select
                        value={editUserRole}
                        onChange={(e) => setEditUserRole(e.target.value as any)}
                        className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                      >
                        <option value="user">Dizimista</option>
                        <option value="conference">Conferência</option>
                        <option value="admin">Administrador</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <label className="inline-flex items-center gap-2 text-sm text-[color:var(--catholic-ink)]">
                        <input
                          type="checkbox"
                          checked={editUserActive}
                          onChange={(e) => setEditUserActive(e.target.checked)}
                          className="h-4 w-4"
                        />
                        Ativo
                      </label>
                    </div>
                  </div>
                </>
              ) : null}

              {userModalMode === 'password' ? (
                <div>
                  <div className="text-sm font-semibold text-[color:var(--catholic-ink)]">Nova senha</div>
                  <input
                    type="password"
                    value={editUserPassword}
                    onChange={(e) => setEditUserPassword(e.target.value)}
                    className="mt-2 h-9 w-full rounded-md border border-[color:rgba(26,28,34,0.18)] bg-white/80 px-3 text-sm text-[color:var(--catholic-ink)] shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--catholic-gold)]"
                    placeholder="Mínimo 8 caracteres"
                  />
                </div>
              ) : null}

              {userModalMode === 'delete' ? (
                <div className="rounded-xl border border-[color:rgba(175,55,55,0.25)] bg-[color:rgba(175,55,55,0.08)] p-4 text-sm text-[color:rgba(26,28,34,0.92)]">
                  Excluir <span className="font-semibold">{selectedUser.name}</span> remove também dados relacionados (ex.: parcelas).
                </div>
              ) : null}

              <div className="flex items-center justify-end gap-2 pt-2">
                <ShadButton variant="ghost" onClick={() => setUserModalOpen(false)}>
                  Cancelar
                </ShadButton>
                {userModalMode === 'edit' ? (
                  <ShimmerButton className="h-10 px-4" disabled={savingUser} onClick={handleUpdateUser}>
                    {savingUser ? 'Salvando…' : 'Salvar'}
                  </ShimmerButton>
                ) : null}
                {userModalMode === 'password' ? (
                  <ShimmerButton className="h-10 px-4" disabled={savingUser} onClick={handleAdminResetPassword}>
                    {savingUser ? 'Salvando…' : 'Alterar senha'}
                  </ShimmerButton>
                ) : null}
                {userModalMode === 'delete' ? (
                  <ShimmerButton className="h-10 px-4" disabled={savingUser} onClick={handleDeleteUser}>
                    {savingUser ? 'Excluindo…' : 'Excluir'}
                  </ShimmerButton>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  )
}
