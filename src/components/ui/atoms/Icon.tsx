'use client'

export type IconName = 'cross' | 'chalice' | 'dove' | 'rosary'

export function Icon({ name, className }: { name: IconName; className?: string }) {
  if (name === 'cross') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M10 3h4v5h5v4h-5v9h-4v-9H5V8h5V3z" fill="currentColor" />
      </svg>
    )
  }

  if (name === 'chalice') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          fill="currentColor"
          d="M7 3h10v4a5 5 0 0 1-4 4.9V15h2v2H9v-2h2v-3.1A5 5 0 0 1 7 7V3zm2 2v2a3 3 0 0 0 6 0V5H9zm0 14h6v2H9v-2z"
        />
      </svg>
    )
  }

  if (name === 'dove') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          fill="currentColor"
          d="M21 11c-3.5 0-6-1.7-7.5-4.2c-.2 3.1-2.5 5.7-6.5 6.3c.9.6 2.2 1.2 4 1.1c-1.2 1.7-3 3-5 3.8c2.7.7 6.9.2 9.7-2.2c2.3-2 3-4.6 3.3-6.1c.5.6 1.3 1.3 2 1.3z"
        />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a4 4 0 0 0-4 4c0 1.6.9 3.1 2.3 3.8l-.9 2.2a3.5 3.5 0 1 0 3 6.6l.7-1.7l.7 1.7a3.5 3.5 0 1 0 3-6.6l-.9-2.2A4 4 0 0 0 16 6a4 4 0 0 0-4-4zm0 2a2 2 0 0 1 2 2c0 1.1-.9 2-2 2s-2-.9-2-2a2 2 0 0 1 2-2z"
      />
    </svg>
  )
}

