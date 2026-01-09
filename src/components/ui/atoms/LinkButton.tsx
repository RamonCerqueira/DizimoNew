'use client'

import type { ComponentProps } from 'react'
import { forwardRef } from 'react'
import Link from 'next/link'

import type { ButtonSize, ButtonVariant } from './Button'

type NextLinkProps = ComponentProps<typeof Link>

export type LinkButtonProps = Omit<NextLinkProps, 'className'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}

function clsx(parts: Array<string | undefined | false>) {
  return parts.filter(Boolean).join(' ')
}

export const LinkButton = forwardRef<HTMLAnchorElement, LinkButtonProps>(function LinkButton(
  { variant = 'outline', size = 'md', className, ...props },
  ref,
) {
  return <Link ref={ref} className={clsx(['btn', `btn-${size}`, `btn-${variant}`, className])} {...props} />
})
