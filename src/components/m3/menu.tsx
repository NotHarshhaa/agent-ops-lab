'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Icon, type IconName } from '@/components/m3/icon'
import { cn } from '@/lib/utils'

export type MenuItem = {
  label: string
  icon?: IconName
  /** Shown in place of the icon. */
  leading?: ReactNode
  /** Makes the item one of a set of choices. */
  checked?: boolean
  onSelect: () => void
}

type TriggerProps = {
  'aria-haspopup': 'menu'
  'aria-expanded': boolean
  'aria-controls': string | undefined
  onClick: () => void
}

/** A button that opens a menu. The FAB menu behaves the same and only looks different. */
export function Menu({
  label,
  items,
  trigger,
  fab,
  className,
  menuClassName = 'top-full right-0 mt-1'
}: {
  label: string
  items: MenuItem[]
  trigger: (props: TriggerProps, open: boolean) => ReactNode
  fab?: boolean
  className?: string
  /** Places the menu next to its button. */
  menuClassName?: string
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    root.current?.querySelector<HTMLElement>('[role=menu] > button')?.focus({ preventScroll: true })
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  const close = () => {
    setOpen(false)
    root.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!open) return
    if (event.key === 'Escape') return close()
    if (event.key === 'Tab') return setOpen(false)
    const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>('[role=menu] > button')]
    const index = buttons.indexOf(document.activeElement as HTMLElement)
    const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: -1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    buttons.at(next % buttons.length)?.focus()
  }

  return (
    <div ref={root} onKeyDown={onKeyDown} className={cn('relative', className)}>
      {trigger(
        {
          'aria-haspopup': 'menu',
          'aria-expanded': open,
          'aria-controls': open ? id : undefined,
          onClick: () => setOpen(!open)
        },
        open
      )}
      {open && (
        <div role="menu" id={id} aria-label={label} className={fab ? 'fab-menu' : cn('menu', menuClassName)}>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
              aria-checked={item.checked}
              tabIndex={-1}
              onClick={() => {
                item.onSelect()
                close()
              }}
              className="state"
            >
              {item.leading ?? (item.icon && <Icon name={item.icon} />)}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** A main action, with related ones in a menu. */
export function SplitButton({
  label,
  icon,
  onClick,
  items,
  variant = 'tonal',
  className
}: {
  label: string
  icon: IconName
  onClick: () => void
  items: MenuItem[]
  variant?: 'filled' | 'tonal'
  className?: string
}) {
  return (
    <Menu
      label="More ways"
      items={items}
      className={cn('split', className)}
      menuClassName="top-full left-0 mt-1"
      trigger={(props) => (
        <>
          <button type="button" onClick={onClick} className={cn('btn state', `btn-${variant}`)}>
            <Icon name={icon} />
            {label}
          </button>
          <button type="button" aria-label="More ways" className={cn('btn state split-menu', `btn-${variant}`)} {...props}>
            <Icon name="keyboard_arrow_down" />
          </button>
        </>
      )}
    />
  )
}
