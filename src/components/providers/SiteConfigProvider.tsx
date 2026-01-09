'use client'

import type { ReactNode } from 'react'
import { createContext, useContext } from 'react'

import type { SiteConfig } from '@/config/site'

const SiteConfigContext = createContext<SiteConfig | null>(null)

export function SiteConfigProvider({ value, children }: { value: SiteConfig; children: ReactNode }) {
  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>
}

export function useSiteConfig() {
  const ctx = useContext(SiteConfigContext)
  if (!ctx) throw new Error('SiteConfigProvider ausente')
  return ctx
}

