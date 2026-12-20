import { IconButton } from '@/components/m3/button'
import { Icon } from '@/components/m3/icon'
import { cn } from '@/lib/utils'

export function SearchBar({
  label,
  value,
  onChange,
  className
}: {
  label: string
  value: string
  onChange: (value: string) => void
  className?: string
}) {
  return (
    <div role="search" className={cn('search', className)}>
      <Icon name="search" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && <IconButton icon="close" label="Clear search" onClick={() => onChange('')} />}
    </div>
  )
}
