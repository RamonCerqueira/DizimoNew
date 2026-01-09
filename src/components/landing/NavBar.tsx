'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

import { useSiteConfig } from '@/components/providers/SiteConfigProvider'
import { useUI } from '@/components/providers/UIProvider'
import { Icon } from '@/components/ui/atoms/Icon'
import { ShimmerButton } from '@/components/ui/magicui/shimmer-button'
import { LinkButton } from '@/components/ui/atoms/LinkButton'
import { Button as ShadButton } from '@/components/ui/shadcn/button'

export function NavBar() {
  const { title, subtitle } = useSiteConfig()
  const { mobileNavOpen, toggleMobileNav, closeMobileNav, openLogin, theme, toggleTheme } = useUI()
  const [activeId, setActiveId] = useState<string>('oracoes')

  const items = useMemo(
    () => [
      { href: '#oracoes', id: 'oracoes', label: 'Orações' },
      { href: '#galeria', id: 'galeria', label: 'Destaque' },
      { href: '#calendario', id: 'calendario', label: 'Calendário' },
      { href: '#doacao', id: 'doacao', label: 'Doação' },
      { href: '#contato', id: 'contato', label: 'Contato' },
    ],
    [],
  )

  useEffect(() => {
    const sections = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => Boolean(el))

    if (sections.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (b.intersectionRatio ?? 0) - (a.intersectionRatio ?? 0))[0]
        if (!visible?.target) return
        setActiveId((visible.target as HTMLElement).id)
      },
      { rootMargin: '-20% 0px -70% 0px', threshold: [0, 0.08, 0.16, 0.24] },
    )

    for (const s of sections) observer.observe(s)
    return () => observer.disconnect()
  }, [items])

  return (
    <nav className="sticky top-0 z-50 " aria-label="Navegação principal">
      <div className="nav-shell p-2">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-3" onClick={closeMobileNav}>
            <div className="w-11 h-11 rounded-full bg-[color:rgba(251,247,239,0.1)] border border-[color:rgba(212,175,55,0.35)] flex items-center justify-center text-[color:var(--catholic-gold)]">
              <Icon name="cross" className="w-6 h-6 icon-glow" />
            </div>
            <div>
              <div className="font-title text-2xl text-[color:var(--catholic-ivory)] leading-tight">{title}</div>
              <div className="text-sm text-[color:rgba(251,247,239,0.72)]">{subtitle}</div>
            </div>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {items.map((item) => (
              <a
                key={item.id}
                href={item.href}
                className={['nav-link', item.id === activeId ? 'is-active' : undefined].filter(Boolean).join(' ')}
              >
                {item.label}
              </a>
            ))}

            <div className="ml-2 flex items-center gap-2">
              {/* <ShadButton size="sm" variant="ghost" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}>
                {theme === 'dark' ? 'Claro' : 'Escuro'}
              </ShadButton> */}
              <LinkButton href="/register" size="sm" variant="outline">
                Cadastro
              </LinkButton>
              <ShimmerButton onClick={openLogin} aria-label="Abrir login" className="h-10 px-4">
                Login
              </ShimmerButton>
            </div>
          </div>

          <ShadButton
            size="sm"
            variant="ghost"
            className="md:hidden"
            onClick={toggleMobileNav}
            aria-label={mobileNavOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-nav"
          >
            {mobileNavOpen ? 'Fechar' : 'Menu'}
          </ShadButton>
        </div>
      </div>

      <div
        id="mobile-nav"
        className={[
          'md:hidden fixed inset-0 z-50',
          mobileNavOpen ? 'pointer-events-auto' : 'pointer-events-none',
        ].join(' ')}
        aria-hidden={!mobileNavOpen}
      >
        <div
          className={[
            'absolute inset-0 bg-black/55 transition-opacity duration-200',
            mobileNavOpen ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeMobileNav()
          }}
        />
        <aside
          className={[
            'absolute left-0 top-0 h-full w-[86vw] max-w-sm',
            'bg-[color:rgba(26,28,34,0.92)] backdrop-blur-md',
            'border-r border-[color:rgba(212,175,55,0.22)] shadow-2xl',
            'transition-transform duration-200 will-change-transform',
            mobileNavOpen ? 'translate-x-0' : '-translate-x-full',
          ].join(' ')}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="p-5 flex items-center justify-between border-b border-[color:rgba(212,175,55,0.18)]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[color:rgba(251,247,239,0.1)] border border-[color:rgba(212,175,55,0.35)] flex items-center justify-center text-[color:var(--catholic-gold)]">
                <Icon name="cross" className="w-5 h-5 icon-glow" />
              </div>
              <div>
                <div className="font-title text-lg text-[color:var(--catholic-ivory)] leading-tight">{title}</div>
                <div className="text-xs text-[color:rgba(251,247,239,0.72)]">{subtitle}</div>
              </div>
            </div>
            <ShadButton size="icon" variant="ghost" onClick={closeMobileNav} aria-label="Fechar menu">
              ×
            </ShadButton>
          </div>

          <div className="p-5 grid gap-3 text-lg">
            {items.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={closeMobileNav}
                className={[
                  'nav-link nav-link--mobile',
                  item.id === activeId ? 'is-active' : undefined,
                ].filter(Boolean).join(' ')}
              >
                {item.label}
              </a>
            ))}

            <div className="grid gap-3 pt-2">
              <ShadButton
                size="md"
                variant="ghost"
                className="w-full justify-start"
                onClick={() => {
                  closeMobileNav()
                  toggleTheme()
                }}
                aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              >
                {theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
              </ShadButton>
              <LinkButton href="/register" size="md" variant="outline" className="w-full" onClick={closeMobileNav}>
                Cadastro
              </LinkButton>
              <ShimmerButton
                className="w-full h-11"
                onClick={() => {
                  closeMobileNav()
                  openLogin()
                }}
              >
                Login
              </ShimmerButton>
            </div>
          </div>
        </aside>
      </div>
    </nav>
  )
}
