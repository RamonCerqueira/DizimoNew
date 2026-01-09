'use client'

import type { ReactNode } from 'react'
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'

type UIState = {
  mobileNavOpen: boolean
  loginOpen: boolean
  theme: 'light' | 'dark'
  openLogin: () => void
  closeLogin: () => void
  setTheme: (theme: 'light' | 'dark') => void
  toggleTheme: () => void
  toggleMobileNav: () => void
  closeMobileNav: () => void
}

const UIContext = createContext<UIState | null>(null)

export function UIProvider({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const [theme, setThemeState] = useState<'light' | 'dark'>('light')
  const lastFocusRef = useRef<HTMLElement | null>(null)

  const applyTheme = (nextTheme: 'light' | 'dark') => {
    setThemeState(nextTheme)
    document.documentElement.dataset.theme = nextTheme
    try {
      localStorage.setItem('theme', nextTheme)
    } catch {}
  }

  const openLogin = () => {
    lastFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setLoginOpen(true)
  }

  const closeLogin = () => {
    setLoginOpen(false)
    window.setTimeout(() => lastFocusRef.current?.focus(), 0)
  }

  const toggleMobileNav = () => setMobileNavOpen((v) => !v)
  const closeMobileNav = () => setMobileNavOpen(false)

  useEffect(() => {
    let stored: string | null = null
    try {
      stored = localStorage.getItem('theme')
    } catch {}

    if (stored === 'light' || stored === 'dark') {
      applyTheme(stored)
    } else {
      const prefersDark =
        typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true
      applyTheme(prefersDark ? 'dark' : 'light')
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMobileNavOpen(false)
      setLoginOpen(false)
      window.setTimeout(() => lastFocusRef.current?.focus(), 0)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const setTheme = (nextTheme: 'light' | 'dark') => applyTheme(nextTheme)
  const toggleTheme = () => applyTheme(theme === 'dark' ? 'light' : 'dark')

  const value = useMemo<UIState>(
    () => ({
      mobileNavOpen,
      loginOpen,
      theme,
      openLogin,
      closeLogin,
      setTheme,
      toggleTheme,
      toggleMobileNav,
      closeMobileNav,
    }),
    [mobileNavOpen, loginOpen, theme],
  )

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>
}

export function useUI() {
  const ctx = useContext(UIContext)
  if (!ctx) throw new Error('UIProvider ausente')
  return ctx
}
