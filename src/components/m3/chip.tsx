import type { ReactNode } from 'react'
import { Icon } from '@/components/m3/icon'

/** Filter chip. Shows a check when it's on. */
export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className="chip state">
      {selected && <Icon name="check" />}
      {children}
    </button>
  )
}
