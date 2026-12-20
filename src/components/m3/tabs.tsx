import { useId, type KeyboardEvent, type ReactNode } from 'react'
import { Icon, type IconName } from '@/components/m3/icon'
import { cn } from '@/lib/utils'

export function Tabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
  secondary,
  className,
  children
}: {
  label: string
  tabs: readonly { value: T; label: string; icon?: IconName }[]
  value: T
  onChange: (value: T) => void
  secondary?: boolean
  className?: string
  /** The content of the selected tab. */
  children: ReactNode
}) {
  const id = useId()
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((tab) => tab.value === value)
    const last = tabs.length - 1
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index ? index - 1 : last, Home: 0, End: last }[
      event.key
    ]
    if (next === undefined) return
    event.preventDefault()
    onChange(tabs[next]!.value)
    event.currentTarget.querySelectorAll<HTMLElement>('[role=tab]')[next]?.focus()
  }
  return (
    <div className={className}>
      <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={cn('tabs', secondary && 'tabs-secondary')}>
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`${id}-${tab.value}`}
            aria-selected={tab.value === value}
            aria-controls={`${id}-panel`}
            tabIndex={tab.value === value ? 0 : -1}
            onClick={() => onChange(tab.value)}
            className="state"
          >
            {tab.icon && <Icon name={tab.icon} />}
            {tab.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${value}`}>
        {children}
      </div>
    </div>
  )
}
