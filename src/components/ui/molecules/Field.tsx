'use client'

import type { ReactNode } from 'react'

export type FieldProps = {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  children: ReactNode
}

export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  return (
    <div className="ui-field">
      <label className="ui-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? <div className="ui-error">{error}</div> : hint ? <div className="ui-hint">{hint}</div> : null}
    </div>
  )
}

