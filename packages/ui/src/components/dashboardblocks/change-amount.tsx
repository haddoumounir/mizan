'use client'
import { t } from '@workspace/ui/lib/language'
import type { ComponentProps } from 'react'

import { cn } from '@workspace/ui/lib/utils'
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowUpIcon, ArrowDownIcon } from "@hugeicons/core-free-icons"

interface ChangeAmountProps extends ComponentProps<'span'> {
  /** Positive for a rise, negative for a fall. Zero shows `No change`. */
  change: number
}

function ChangeAmount({ change, children, className, ...props }: ChangeAmountProps) {
  if (change === 0) {
    return (
      <span data-slot='change-amount' className={className} {...props}>
        No change
      </span>
    )
  }

  return (
    <span
      data-slot='change-amount'
      className={cn(
        'inline-flex items-baseline gap-0.5 [&_svg]:size-3.5 [&_svg]:self-center',
        className,
      )}
      {...props}
    >
      {change > 0 ? (
        <HugeiconsIcon icon={ArrowUpIcon} strokeWidth={2} aria-hidden />
      ) : (
        <HugeiconsIcon icon={ArrowDownIcon} strokeWidth={2} aria-hidden />
      )}
      <span className='sr-only'>{change > 0 ? t('Up') : t('Down')} </span>
      {children}
    </span>
  )
}

export { ChangeAmount }
export type { ChangeAmountProps }
