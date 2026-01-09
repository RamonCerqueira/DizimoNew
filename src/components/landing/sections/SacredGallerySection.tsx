'use client'

import { useEffect, useRef, useState } from 'react'

export function SacredGallerySection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const mediaRef = useRef<HTMLDivElement | null>(null)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [showVideo, setShowVideo] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)

  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
  const fallbackPoster =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(`<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0e1426"/>
      <stop offset="0.55" stop-color="#1f4aa6"/>
      <stop offset="1" stop-color="#4b1d59"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="20%" r="70%">
      <stop offset="0" stop-color="#f3d483" stop-opacity="0.85"/>
      <stop offset="0.55" stop-color="#d4af37" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <pattern id="mosaic" width="80" height="80" patternUnits="userSpaceOnUse">
      <rect width="80" height="80" fill="rgba(255,255,255,0.04)"/>
      <rect x="0" y="0" width="40" height="40" fill="rgba(243,212,131,0.12)"/>
      <rect x="40" y="0" width="40" height="40" fill="rgba(46,102,209,0.12)"/>
      <rect x="0" y="40" width="40" height="40" fill="rgba(107,43,122,0.12)"/>
      <rect x="40" y="40" width="40" height="40" fill="rgba(255,255,255,0.06)"/>
      <path d="M0 40H80M40 0V80" stroke="rgba(0,0,0,0.25)" stroke-width="2"/>
    </pattern>
    <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="6" result="blur"/>
      <feColorMatrix in="blur" type="matrix"
        values="1 0 0 0 0
                0 1 0 0 0
                0 0 1 0 0
                0 0 0 0.75 0" result="glow"/>
      <feMerge>
        <feMergeNode in="glow"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>

  <rect width="1200" height="800" fill="url(#bg)"/>
  <rect width="1200" height="800" fill="url(#mosaic)" opacity="0.65"/>
  <rect width="1200" height="800" fill="url(#halo)"/>

  <g transform="translate(600 380)" filter="url(#softGlow)">
    <circle r="220" fill="rgba(251,247,239,0.08)" stroke="rgba(212,175,55,0.26)" stroke-width="2"/>
    <circle r="170" fill="rgba(251,247,239,0.06)" stroke="rgba(212,175,55,0.18)" stroke-width="2"/>
    <path d="M10 3h4v5h5v4h-5v9h-4v-9H5V8h5V3z" transform="translate(-84 -84) scale(7)" fill="#f3d483"/>
  </g>
</svg>`)
  const subscribeMediaQuery = (mq: MediaQueryList, cb: () => void) => {
    const mql = mq as MediaQueryList & {
      addListener?: (listener: () => void) => void
      removeListener?: (listener: () => void) => void
    }

    if (mql.addEventListener) mql.addEventListener('change', cb)
    else mql.addListener?.(cb)

    return () => {
      if (mql.removeEventListener) mql.removeEventListener('change', cb)
      else mql.removeListener?.(cb)
    }
  }

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setPrefersReducedMotion(mq.matches)
    update()
    return subscribeMediaQuery(mq, update)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const update = () => setShowVideo(mq.matches && !prefersReducedMotion && !videoFailed)
    update()
    return subscribeMediaQuery(mq, update)
  }, [prefersReducedMotion, videoFailed])

  useEffect(() => {
    if (prefersReducedMotion) return
    const section = sectionRef.current
    const media = mediaRef.current
    if (!section || !media) return

    let rafId = 0
    const update = () => {
      rafId = 0
      const rect = section.getBoundingClientRect()
      const translateY = clamp(-rect.top * 0.6, -120, 120)
      media.style.transform = `translate3d(0, ${translateY}px, 0)`
    }

    const schedule = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(update)
    }

    const onScroll = () => schedule()
    const onResize = () => schedule()

    const observer = new IntersectionObserver(
      (entries) => {
        const isActive = entries.some((e) => e.isIntersecting)
        if (isActive) {
          window.addEventListener('scroll', onScroll, { passive: true })
          window.addEventListener('resize', onResize, { passive: true })
          schedule()
          return
        }

        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('resize', onResize)
        if (rafId) window.cancelAnimationFrame(rafId)
        rafId = 0
      },
      { root: null, threshold: 0, rootMargin: '200px 0px' },
    )

    observer.observe(section)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      if (rafId) window.cancelAnimationFrame(rafId)
      observer.disconnect()
    }
  }, [prefersReducedMotion])

  return (
    <section
      id="galeria"
      ref={sectionRef}
      className="relative overflow-hidden px-4 py-18 md:py-24"
      aria-label="Destaque"
    >
      <div className="absolute inset-0">
        <div
          ref={mediaRef}
          className="absolute -inset-10 will-change-transform"
          style={{ transform: 'translate3d(0, 0, 0)' }}
          aria-hidden="true"
        >
          {showVideo ? (
            <video
              className="h-full w-full object-cover"
              autoPlay
              muted
              playsInline
              loop
              preload="metadata"
              poster={fallbackPoster}
              onError={() => {
                setVideoFailed(true)
                setShowVideo(false)
              }}
            >
              <source src="/media/hero-sacro.mp4" type="video/mp4" />
            </video>
          ) : (
            <img src={fallbackPoster} alt="" className="h-full w-full object-cover" loading="lazy" />
          )}
        </div>

        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.30) 38%, rgba(14,20,38,0.88) 100%)',
          }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 catholic-vitrail opacity-45" aria-hidden="true" />
      </div>

      <div className="container mx-auto relative">
        <div className="max-w-3xl">
          <p className="uppercase tracking-[0.22em] text-base text-[color:rgba(251,247,239,0.75)]">
            Um instante de contemplação
          </p>
          <h2 className="font-title text-4xl md:text-6xl text-[color:var(--catholic-ivory)] mt-4 leading-tight">
            Beleza que acolhe, transparência que fortalece
          </h2>
          <p className="mt-5 text-xl md:text-2xl text-[color:rgba(251,247,239,0.84)] leading-relaxed">
          Um convite à pausa, à reflexão e à compreensão do valor do dízimo como gesto de fé, partilha e compromisso com a comunidade.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#doacao" className="btn btn-lg btn-primary w-full sm:w-auto">
              Fazer Doação
            </a>
            <a href="#contato" className="btn btn-lg btn-outline w-full sm:w-auto">
              Falar com a Pastoral
            </a>
          </div>

          {prefersReducedMotion ? (
            <div className="mt-4 text-base text-[color:rgba(251,247,239,0.72)]">
              Animações reduzidas conforme sua preferência do sistema.
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
