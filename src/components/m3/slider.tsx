import type { CSSProperties } from 'react'

export function Slider({
  label,
  min,
  max,
  step,
  value,
  onChange
}: {
  label: string
  min: number
  max: number
  step: number
  value: number
  onChange: (value: number) => void
}) {
  const position = Math.min(1, Math.max(0, (value - min) / (max - min)))
  return (
    <div className="relative mt-1" style={{ '--p': position } as CSSProperties}>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="slider"
      />
      <span aria-hidden className="slider-value">
        {value.toLocaleString('en')}
      </span>
    </div>
  )
}
