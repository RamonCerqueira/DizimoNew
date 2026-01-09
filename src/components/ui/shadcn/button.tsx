'use client'

import type { ButtonHTMLAttributes } from 'react'
import { forwardRef } from 'react'

import { cn } from '@/lib/cn'

export type ButtonVariant = 'default' | 'secondary' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'default', size = 'md', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:opacity-90 active:scale-[0.99]',
        'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[color:var(--catholic-focus)]',
        'disabled:pointer-events-none disabled:opacity-60',
        size === 'sm' && 'h-9 px-3 text-sm',
        size === 'md' && 'h-10 px-4 text-sm',
        size === 'lg' && 'h-11 px-5 text-base',
        size === 'icon' && 'h-10 w-10 p-0',
        variant === 'default' &&
          'bg-[color:var(--catholic-gold)] text-[color:rgba(26,28,34,0.96)] shadow-[0_14px_34px_rgba(20,20,20,0.18)] hover:bg-[color:var(--catholic-gold-2)]',
        variant === 'secondary' &&
          'bg-[color:rgba(31,74,166,0.92)] text-[color:rgba(251,247,239,0.96)] hover:bg-[color:rgba(46,102,209,0.92)]',
        variant === 'outline' &&
          'border border-[color:rgba(212,175,55,0.35)] bg-[color:rgba(212,175,55,0.10)] text-[color:rgba(251,247,239,0.96)] hover:bg-[color:rgba(212,175,55,0.16)]',
        variant === 'ghost' &&
          'bg-transparent text-[color:rgba(251,247,239,0.92)] hover:bg-[color:rgba(251,247,239,0.08)]',
        className,
      )}
      {...props}
    />
  )
})
