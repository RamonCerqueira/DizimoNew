'use client'

import { useMemo, useState } from 'react'

import { useSiteConfig } from '@/components/providers/SiteConfigProvider'
import type { FeastTone } from '@/lib/liturgical'
import { endOfMonth, getFeastsForYear, isoDateKey, startOfMonth } from '@/lib/liturgical'

function toneClasses(tone: FeastTone) {
  if (tone === 'gold') return 'ring-[color:var(--catholic-gold)] bg-[color:rgba(212,175,55,0.14)] text-[color:var(--catholic-ink)]'
  if (tone === 'marian')
    return 'ring-[color:rgba(46,102,209,0.9)] bg-[color:rgba(46,102,209,0.12)] text-[color:var(--catholic-ink)]'
  return 'ring-[color:rgba(107,43,122,0.9)] bg-[color:rgba(107,43,122,0.12)] text-[color:var(--catholic-ink)]'
}

export function LiturgicalCalendarSection() {
  const { year } = useSiteConfig()
  const now = useMemo(() => new Date(), [])
  const today = useMemo(() => new Date(year, now.getMonth(), now.getDate()), [now, year])
  const [view, setView] = useState(() => startOfMonth(new Date(year, now.getMonth(), 1)))

  const monthStart = useMemo(() => startOfMonth(view), [view])
  const monthEnd = useMemo(() => endOfMonth(view), [view])

  const feasts = useMemo(() => getFeastsForYear(monthStart.getFullYear()), [monthStart])
  const feastsByKey = useMemo(() => {
    const map = new Map<string, (typeof feasts)[number]>()
    for (const f of feasts) map.set(isoDateKey(f.date), f)
    return map
  }, [feasts])

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(monthStart)
  }, [monthStart])

  const calendarCells = useMemo(() => {
    const startOffset = monthStart.getDay()
    const daysInMonth = monthEnd.getDate()
    const total = startOffset + daysInMonth
    const weeks = Math.ceil(total / 7) * 7
    return Array.from({ length: weeks }, (_, i) => {
      const day = i - startOffset + 1
      if (day < 1 || day > daysInMonth) return null
      return new Date(monthStart.getFullYear(), monthStart.getMonth(), day)
    })
  }, [monthStart, monthEnd])

  const monthFeasts = useMemo(() => {
    return feasts.filter(
      (f) => f.date.getFullYear() === monthStart.getFullYear() && f.date.getMonth() === monthStart.getMonth(),
    )
  }, [feasts, monthStart])

  return (
    <section id="calendario" className="py-16 px-4">
      <div className="container mx-auto">
        <div className="text-center mb-10">
          <p className="uppercase tracking-[0.22em] text-base text-[color:rgba(251,247,239,0.75)]">Tempo litúrgico</p>
          <h2 className="font-title text-4xl md:text-5xl text-[color:var(--catholic-ivory)] mt-3">Calendário litúrgico</h2>
        </div>

        <div className="grid lg:grid-cols-[1.3fr_0.7fr] gap-6 items-start">
          <div className="rounded-2xl parchment p-6 md:p-8">
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setView(new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1))}
                className="btn btn-sm btn-ivory"
                aria-label="Mês anterior"
              >
                ←
              </button>
              <div className="text-center">
                <p className="font-title text-2xl text-[color:var(--catholic-ink)] capitalize">{monthLabel}</p>
                <p className="text-sm text-[color:rgba(21,21,21,0.66)]">Destaques de solenidades e memórias</p>
              </div>
              <button
                type="button"
                onClick={() => setView(new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1))}
                className="btn btn-sm btn-ivory"
                aria-label="Próximo mês"
              >
                →
              </button>
            </div>

            <div className="mt-6 grid grid-cols-7 gap-2 text-center text-base">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((d) => (
                <div key={d} className="py-2 font-semibold text-[color:rgba(21,21,21,0.72)]">
                  {d}
                </div>
              ))}
              {calendarCells.map((date, idx) => {
                if (!date) return <div key={idx} className="h-12 rounded-xl" />
                const key = isoDateKey(date)
                const feast = feastsByKey.get(key)
                const isToday = isoDateKey(date) === isoDateKey(today)
                const base =
                  'h-12 rounded-xl border border-[color:rgba(26,28,34,0.12)] flex flex-col items-center justify-center leading-none transition'
                const focus = feast ? `ring-1 ${toneClasses(feast.tone)}` : 'hover:bg-[color:rgba(26,28,34,0.05)]'
                const todayRing = isToday
                  ? 'ring-2 ring-[color:rgba(31,74,166,0.75)] shadow-[0_0_0_4px_rgba(31,74,166,0.12)]'
                  : ''

                return (
                  <div key={key} className={[base, focus, todayRing].join(' ')}>
                    <div className="text-base font-semibold">{date.getDate()}</div>
                    {feast ? <div className="mt-1 text-[10px] px-2 truncate w-full">{feast.title}</div> : null}
                  </div>
                )
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[color:rgba(212,175,55,0.35)] ring-1 ring-[color:var(--catholic-gold)]" />
                Solenidade
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[color:rgba(46,102,209,0.25)] ring-1 ring-[color:rgba(46,102,209,0.9)]" />
                Mariano
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[color:rgba(107,43,122,0.25)] ring-1 ring-[color:rgba(107,43,122,0.9)]" />
                Penitencial
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-transparent ring-2 ring-[color:rgba(31,74,166,0.75)]" />
                Hoje
              </span>
            </div>
          </div>

          <div className="rounded-2xl stone p-6 md:p-8">
            <div className="flex items-center justify-between">
              <h3 className="font-title text-2xl text-[color:var(--catholic-ivory)]">Festividades</h3>
              <span className="text-[color:rgba(212,175,55,0.9)]">✶</span>
            </div>
            <div className="mt-4 space-y-3">
              {monthFeasts.length ? (
                monthFeasts.map((f) => (
                  <div
                    key={isoDateKey(f.date)}
                    className="rounded-xl border border-[color:rgba(255,255,255,0.12)] px-4 py-3 bg-[color:rgba(251,247,239,0.06)]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-[color:rgba(251,247,239,0.84)]">{f.title}</div>
                      <div className="text-sm text-[color:rgba(251,247,239,0.64)]">
                        {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' }).format(f.date)}
                      </div>
                    </div>
                    <div className="mt-2">
                      <span
                        className={[
                          'inline-flex items-center rounded-full px-2.5 py-1 text-xs ring-1',
                          f.tone === 'gold'
                            ? 'bg-[color:rgba(212,175,55,0.18)] text-[color:rgba(251,247,239,0.9)] ring-[color:rgba(212,175,55,0.65)]'
                            : f.tone === 'marian'
                              ? 'bg-[color:rgba(46,102,209,0.18)] text-[color:rgba(251,247,239,0.9)] ring-[color:rgba(46,102,209,0.6)]'
                              : 'bg-[color:rgba(107,43,122,0.18)] text-[color:rgba(251,247,239,0.9)] ring-[color:rgba(107,43,122,0.6)]',
                        ].join(' ')}
                      >
                        {f.tone === 'gold' ? 'Solenidade' : f.tone === 'marian' ? 'Mariano' : 'Penitencial'}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-[color:rgba(251,247,239,0.72)]">Sem festividades registradas para este mês.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

