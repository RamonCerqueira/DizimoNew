'use client'

import dynamic from 'next/dynamic'

import { siteConfig } from '@/config/site'
import { SiteConfigProvider } from '@/components/providers/SiteConfigProvider'
import { UIProvider } from '@/components/providers/UIProvider'
import { Footer } from '@/components/landing/Footer'
import { HeroSection } from '@/components/landing/HeroSection'
import { LoginModal } from '@/components/landing/LoginModal'
import { NavBar } from '@/components/landing/NavBar'

const DailyPrayersSection = dynamic(
  () => import('@/components/landing/sections/DailyPrayersSection').then((m) => m.DailyPrayersSection),
  { ssr: false },
)
const SacredGallerySection = dynamic(
  () => import('@/components/landing/sections/SacredGallerySection').then((m) => m.SacredGallerySection),
  { ssr: false },
)
const LiturgicalCalendarSection = dynamic(
  () => import('@/components/landing/sections/LiturgicalCalendarSection').then((m) => m.LiturgicalCalendarSection),
  { ssr: false },
)
const DonationSection = dynamic(
  () => import('@/components/landing/sections/DonationSection').then((m) => m.DonationSection),
  { ssr: false },
)
const ContactSection = dynamic(
  () => import('@/components/landing/sections/ContactSection').then((m) => m.ContactSection),
  { ssr: false },
)

export default function LandingPageClient() {
  return (
    <SiteConfigProvider value={siteConfig}>
      <UIProvider>
        <div className="min-h-screen bg-[color:var(--catholic-ivory)]">
          <a className="skip-link" href="#conteudo">
            Pular para o conteúdo
          </a>

          <header className="catholic-vitrail">
            <NavBar />

            <main id="conteudo">
              <HeroSection />
              <DailyPrayersSection />
              <SacredGallerySection />
              <LiturgicalCalendarSection />
            </main>
          </header>

          <DonationSection />
          <ContactSection />
          <Footer />
          <LoginModal />
        </div>
      </UIProvider>
    </SiteConfigProvider>
  )
}

