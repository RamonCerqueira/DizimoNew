'use client'

import type { ButtonHTMLAttributes } from 'react'
import { forwardRef } from 'react'

import { cn } from '@/lib/cn'

export type ShimmerButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  shimmerClassName?: string
}

export const ShimmerButton = forwardRef<HTMLButtonElement, ShimmerButtonProps>(function ShimmerButton(
  { className, shimmerClassName, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'relative inline-flex items-center justify-center overflow-hidden rounded-xl px-4 py-2 font-semibold',
        'bg-[color:rgba(212,175,55,0.14)] text-[color:rgba(251,247,239,0.96)] border border-[color:rgba(212,175,55,0.35)]',
        'shadow-[0_14px_34px_rgba(0,0,0,0.18)]',
        'transition hover:-translate-y-0.5 active:translate-y-0 active:opacity-90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[color:var(--catholic-focus)]',
        'disabled:pointer-events-none disabled:opacity-60',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-0 opacity-70',
          'bg-[radial-gradient(280px_220px_at_30%_10%,rgba(243,212,131,0.30),transparent_60%),radial-gradient(240px_200px_at_75%_18%,rgba(46,102,209,0.20),transparent_60%)]',
          'animate-[divineShimmer_6s_ease-in-out_infinite]',
          shimmerClassName,
        )}
      />
      <span className="relative">{props.children}</span>
    </button>
  )
})
