import type { ComponentProps } from 'react'
import { Icon, type IconName } from '@/components/m3/icon'
import { cn } from '@/lib/utils'

type Variant = 'filled' | 'tonal' | 'elevated' | 'outlined' | 'text'
type Look = { variant?: Variant; size?: 'md' | 'lg' }

/** The classes of a button, for links that look like one. */
export const buttonClass = ({ variant = 'filled', size = 'md' }: Look = {}, className?: string) =>
  cn('btn state', `btn-${variant}`, size === 'lg' && 'btn-lg', className)

export function Button({
  variant,
  size,
  icon,
  className,
  children,
  ...props
}: Look & { icon?: IconName } & ComponentProps<'button'>) {
  return (
    <button type="button" className={buttonClass({ variant, size }, className)} {...props}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  )
}

export function IconButton({
  icon,
  label,
  variant,
  tip,
  className,
  ...props
}: {
  icon: IconName
  label: string
  variant?: 'tonal' | 'filled'
  /** Where the tooltip goes. `end` keeps it inside the right edge of the screen. */
  tip?: 'top' | 'end'
} & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tip={label}
      data-tip-side={tip}
      className={cn('icon-btn state', variant && `icon-btn-${variant}`, className)}
      {...props}
    >
      <Icon name={icon} />
    </button>
  )
}
