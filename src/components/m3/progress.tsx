import type { ReactNode } from 'react'

/** Wavy linear progress. It goes flat when nothing is moving. */
export function LinearProgress({ label, value, flat }: { label: string; value: number; flat?: boolean }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(value * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      data-flat={flat || undefined}
      className="progress"
    >
      <span style={{ width: `${value * 100}%` }} />
      <span />
    </div>
  )
}

const WAVES = 12
const wave = Array.from({ length: 181 }, (_, i) => {
  const angle = (i / 180) * 2 * Math.PI
  const radius = 45 + 1.8 * Math.cos(WAVES * angle)
  return `${(50 + radius * Math.sin(angle)).toFixed(2)} ${(50 - radius * Math.cos(angle)).toFixed(2)}`
}).join('L')

/** Wavy circular progress with content in the middle. */
export function CircularProgress({ value, children }: { value: number; children: ReactNode }) {
  // The round ends of both strokes reach past their length, so leave a gap between them.
  const gap = value > 0 && value < 1 ? 4 : 0
  const active = Math.max(0, value * 100 - gap)
  const rest = Math.max(0, 100 - value * 100 - gap)
  return (
    <div className="relative grid size-48 place-items-center">
      <svg aria-hidden viewBox="0 0 100 100" fill="none" strokeWidth="5" strokeLinecap="round" className="absolute inset-0">
        {rest > 0 && (
          <circle
            cx="50"
            cy="50"
            r="45"
            pathLength="100"
            strokeDasharray={`${rest} 100`}
            strokeDashoffset={-(value * 100 + (value > 0 ? gap / 2 : 0))}
            transform="rotate(-90 50 50)"
            className="stroke-current opacity-20"
          />
        )}
        {active > 0 && (
          <path d={`M${wave}`} pathLength="100" strokeDasharray={`${active} 100`} strokeDashoffset={-gap / 2} className="stroke-current" />
        )}
      </svg>
      {children}
    </div>
  )
}
