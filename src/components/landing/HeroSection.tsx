'use client'

import { useUI } from '@/components/providers/UIProvider'
import { Button } from '@/components/ui/atoms/Button'
import { LinkButton } from '@/components/ui/atoms/LinkButton'

export function HeroSection() {
  const { openLogin } = useUI()

  return (
    <section className="relative py-18 md:py-24 px-4">
      <div className="container mx-auto">
        <div className="max-w-3xl">
          <p className="uppercase tracking-[0.22em] text-base text-[color:rgba(251,247,239,0.75)]">
            Identidade, fé e transparência
          </p>
          <h1 className="font-title text-4xl md:text-6xl text-[color:var(--catholic-ivory)] mt-4 leading-tight">
            Um espaço digno para servir e contribuir
          </h1>
          <p className="mt-5 text-xl md:text-2xl text-[color:rgba(251,247,239,0.82)] leading-relaxed">
            Tudo é pensado para acolher, informar e acompanhar a comunidade, reforçando a fé e a transparência na missão pastoral.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" variant="primary" className="w-full sm:w-auto" onClick={openLogin}>
              Acessar Painel
            </Button>
            <LinkButton href="#doacao" size="lg" variant="ghost" className="w-full sm:w-auto">
              Fazer Doação
            </LinkButton>
            <LinkButton href="#calendario" size="lg" variant="outline" className="w-full sm:w-auto">
              Ver Calendário
            </LinkButton>
          </div>

          {/* <div className="mt-10 flex flex-wrap items-center gap-3 text-base text-[color:rgba(251,247,239,0.75)]">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[color:rgba(212,175,55,0.85)]" />
              Dourado e púrpura
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[color:rgba(46,102,209,0.85)]" />
              Azul mariano
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[color:rgba(251,247,239,0.92)]" />
              Branco e pergaminho
            </span>
          </div> */}
        </div>
      </div>
    </section>
  )
}

