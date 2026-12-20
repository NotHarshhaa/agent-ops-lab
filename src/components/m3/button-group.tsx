import { cn } from '@/lib/utils'

/** Connected button group: the selected button becomes a full pill. */
export function ButtonGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  className
}: {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={cn('btn-group', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="state"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
