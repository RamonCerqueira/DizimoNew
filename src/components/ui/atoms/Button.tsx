'use client'

import type { ButtonHTMLAttributes } from 'react'
import { forwardRef } from 'react'

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'ivory' | 'marian' | 'purple'
export type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}

function clsx(parts: Array<string | undefined | false>) {
  return parts.filter(Boolean).join(' ')
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={clsx(['btn', `btn-${size}`, `btn-${variant}`, className])}
      {...props}
    />
  )
})
