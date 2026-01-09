'use client'

import { useEffect, useMemo, useState } from 'react'

import { Icon } from '@/components/ui/atoms/Icon'
import { ShimmerButton } from '@/components/ui/magicui/shimmer-button'
import { Button as ShadButton } from '@/components/ui/shadcn/button'
import { Card, CardContent, CardHeader } from '@/components/ui/shadcn/card'

type Prayer = {
  id: string
  title: string
  text: string
  verseText?: string
  verseRef?: string
}

function normalizeNewlines(text: string) {
  return text.replace(/\r\n/g, '\n').trim()
}

function safeStorageGet(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeStorageSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {}
}

export function DailyPrayersSection() {
  const [loading, setLoading] = useState(true)
  const [prayers, setPrayers] = useState<Prayer[]>([])
  const [error, setError] = useState<string | null>(null)
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set())

  const iconByIndex = useMemo(() => ['dove', 'cross', 'rosary'] as const, [])

  useEffect(() => {
    const raw = safeStorageGet('favorite_prayers')
    if (!raw) return
    try {
      const ids = JSON.parse(raw)
      if (Array.isArray(ids)) setFavorites(new Set(ids.filter((v) => typeof v === 'string')))
    } catch {}
  }, [])

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch('/api/prayers/daily', { cache: 'no-store' })
        if (!res.ok) throw new Error('Falha ao carregar orações')
        const data = (await res.json()) as { prayers?: Prayer[] }
        const list = Array.isArray(data.prayers) ? data.prayers : []
        if (!cancelled) setPrayers(list)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Falha ao carregar orações')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [])

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      safeStorageSet('favorite_prayers', JSON.stringify(Array.from(next)))
      return next
    })
  }

  const sharePrayer = async (p: Prayer) => {
    const content = normalizeNewlines(`${p.title}\n\n${p.text}`)
    const shareData = { title: p.title, text: content }

    const anyNav = navigator as any
    if (typeof anyNav?.share === 'function') {
      try {
        await anyNav.share(shareData)
        return
      } catch {}
    }

    if (typeof navigator?.clipboard?.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(content)
        return
      } catch {}
    }

    window.prompt('Copie e compartilhe:', content)
  }

  return (
    <section id="oracoes" className="py-16 px-4">
      <div className="container mx-auto">
        <div className="text-center mb-10">
          <p className="uppercase tracking-[0.22em] text-base text-[color:rgba(251,247,239,0.75)]">
            Espiritualidade cotidiana
          </p>
          <h2 className="font-title text-4xl md:text-5xl text-[color:var(--catholic-ivory)] mt-3">Orações diárias</h2>
          <p className="mt-3 text-lg text-[color:rgba(251,247,239,0.78)] max-w-2xl mx-auto">
            Conteúdos renovados diariamente com inspiração bíblica e oração guiada.
          </p>
        </div>

        {error ? (
          <div className="max-w-2xl mx-auto rounded-2xl parchment p-6 text-center">
            <div className="text-[color:var(--catholic-ink)] text-lg">{error}</div>
            <div className="mt-4">
              <ShadButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  window.location.reload()
                }}
              >
                Tentar novamente
              </ShadButton>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(loading ? Array.from({ length: 3 }) : prayers).map((p, i) => {
              const prayer = p as Prayer | undefined
              const id = prayer?.id ?? `skeleton-${i}`
              const isFav = favorites.has(id)

              return (
                <Card
                  key={id}
                  className="divine-card parchment overflow-hidden transition-transform duration-300 will-change-transform hover:-translate-y-1 focus-within:-translate-y-1"
                >
                  <CardHeader className="p-6 pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex w-11 h-11 items-center justify-center rounded-full bg-[color:rgba(26,28,34,0.92)] text-[color:var(--catholic-gold)]">
                          <Icon name={iconByIndex[i % iconByIndex.length]} className="w-5 h-5 icon-glow" />
                        </span>
                        <div>
                          <h3 className="font-title text-2xl text-[color:var(--catholic-ink)] leading-tight">
                            {loading ? 'Carregando…' : prayer?.title}
                          </h3>
                          <div className="mt-1 text-sm text-[color:var(--catholic-ink-soft)]">
                            {loading
                              ? 'Atualizando conteúdo diário'
                              : prayer?.verseRef
                                ? `Inspiração: ${prayer.verseRef}`
                                : 'Oração guiada'}
                          </div>
                        </div>
                      </div>

                      <ShadButton
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                        aria-pressed={isFav}
                        disabled={loading || !prayer}
                        onClick={() => (prayer ? toggleFavorite(prayer.id) : undefined)}
                        className="h-9 px-3 text-[color:var(--catholic-ink)] hover:bg-[color:rgba(26,28,34,0.06)]"
                      >
                        {isFav ? 'Favorito' : 'Favoritar'}
                      </ShadButton>
                    </div>
                  </CardHeader>

                  <CardContent className="p-6">
                    <p className="text-lg text-[color:var(--catholic-ink)] leading-relaxed whitespace-pre-line">
                      {loading ? '…' : prayer?.text}
                    </p>
                  </CardContent>

                  <div className="px-6 pb-6 flex items-center justify-between gap-3">
                    <div className="text-sm text-[color:var(--catholic-ink-soft)]">
                      {loading ? '' : isFav ? 'Salvo nos favoritos' : 'Toque para salvar ou compartilhar'}
                    </div>
                    <ShimmerButton
                      disabled={loading || !prayer}
                      onClick={() => (prayer ? sharePrayer(prayer) : undefined)}
                      aria-label="Compartilhar oração"
                      className="h-9 px-3 text-sm"
                    >
                      Compartilhar
                    </ShimmerButton>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
