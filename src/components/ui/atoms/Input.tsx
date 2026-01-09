'use client'

import type { InputHTMLAttributes } from 'react'
import { forwardRef } from 'react'

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  inputSize?: 'sm' | 'md' | 'lg'
}

function clsx(parts: Array<string | undefined | false>) {
  return parts.filter(Boolean).join(' ')
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { inputSize = 'md', className, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={clsx(['ui-input', `ui-input--${inputSize}`, className])}
      {...props}
    />
  )
})

