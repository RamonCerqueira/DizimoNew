'use client'

import { useSiteConfig } from '@/components/providers/SiteConfigProvider'

export function Footer() {
  const { year, parishName } = useSiteConfig()
  return (
    <footer className="stone text-white py-10 px-4">
      <div className="container mx-auto text-center">
        <p className="font-title text-xl text-[color:var(--catholic-ivory)]">© {year} {parishName}</p>
        <p className="mt-2 text-[color:rgba(251,247,239,0.72)]">Pastoral do Dízimo · Todos os direitos reservados</p>
      </div>
    </footer>
  )
}
