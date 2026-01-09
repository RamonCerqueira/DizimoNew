'use client'

import type { TextareaHTMLAttributes } from 'react'
import { forwardRef } from 'react'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  textareaSize?: 'sm' | 'md' | 'lg'
}

function clsx(parts: Array<string | undefined | false>) {
  return parts.filter(Boolean).join(' ')
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { textareaSize = 'md', className, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={clsx(['ui-textarea', `ui-textarea--${textareaSize}`, className])}
      {...props}
    />
  )
})

