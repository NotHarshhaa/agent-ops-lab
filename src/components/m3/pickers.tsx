'use client'

import { useState, type CSSProperties, type KeyboardEvent } from 'react'
import { Button, IconButton } from '@/components/m3/button'
import { ButtonGroup } from '@/components/m3/button-group'
import { Dialog } from '@/components/m3/dialog'
import { cn } from '@/lib/utils'

type PickerProps = { open: boolean; value: Date; onClose: () => void; onPick: (value: Date) => void }

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

/** Keeps the time of day, and stays inside the new month. */
const withDate = (date: Date, year: number, month: number, day: number) => {
  const next = new Date(date)
  next.setFullYear(year, month, Math.min(day, new Date(year, month + 1, 0).getDate()))
  return next
}

export function DatePicker({ open, value, onClose, onPick }: PickerProps) {
  const [draft, setDraft] = useState(value)
  const [today] = useState(() => new Date())
  const year = draft.getFullYear()
  const month = draft.getMonth()
  const lead = new Date(year, month, 1).getDay()
  const days = new Date(year, month + 1, 0).getDate()

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = DAY_STEPS[event.key]
    if (!step) return
    event.preventDefault()
    const next = new Date(draft)
    next.setDate(next.getDate() + step)
    setDraft(next)
    const grid = event.currentTarget
    requestAnimationFrame(() => grid.querySelector<HTMLElement>('[aria-pressed=true]')?.focus())
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Select date"
      actions={
        <>
          <Button variant="text" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="text" onClick={() => onPick(draft)}>
            OK
          </Button>
        </>
      }
    >
      <p className="type-headline-lg border-b pb-3">
        {draft.toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}
      </p>
      <div className="flex items-center justify-between py-2">
        <p aria-live="polite" className="type-label-lg pl-2 text-on-surface-variant">
          {draft.toLocaleDateString('en', { month: 'long', year: 'numeric' })}
        </p>
        <div>
          <IconButton
            icon="chevron_left"
            label="Previous month"
            onClick={() => setDraft(withDate(draft, year, month - 1, draft.getDate()))}
          />
          <IconButton
            icon="chevron_right"
            label="Next month"
            tip="end"
            onClick={() => setDraft(withDate(draft, year, month + 1, draft.getDate()))}
          />
        </div>
      </div>
      <div role="group" aria-label="Days" onKeyDown={onKeyDown} className="grid grid-cols-7 place-items-center gap-y-0.5">
        {WEEKDAYS.map((day) => (
          <abbr key={day} title={day} className="type-body-md grid size-10 place-items-center no-underline">
            {day[0]}
          </abbr>
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = new Date(year, month, i + 1)
          const selected = i + 1 === draft.getDate()
          return (
            <button
              key={i}
              type="button"
              aria-pressed={selected}
              aria-label={day.toLocaleDateString('en', { dateStyle: 'full' })}
              aria-current={sameDay(day, today) ? 'date' : undefined}
              tabIndex={selected ? 0 : -1}
              onClick={() => setDraft(withDate(draft, year, month, i + 1))}
              style={i ? undefined : { gridColumnStart: lead + 1 }}
              className={cn(
                'state type-body-md size-10 rounded-full transition-colors',
                selected
                  ? 'bg-primary text-on-primary'
                  : sameDay(day, today) && 'text-primary inset-ring inset-ring-primary'
              )}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
    </Dialog>
  )
}

const pad = (value: number) => String(value).padStart(2, '0')

export function TimePicker({ open, value, onClose, onPick }: PickerProps) {
  const [hours, setHours] = useState(value.getHours())
  const [minutes, setMinutes] = useState(value.getMinutes())
  const [part, setPart] = useState<'hour' | 'minute'>('hour')
  const afternoon = hours >= 12
  const numbers =
    part === 'hour' ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : Array.from({ length: 12 }, (_, i) => i * 5)
  const shown = part === 'hour' ? hours % 12 || 12 : minutes
  const angle = part === 'hour' ? (hours % 12) * 30 : minutes * 6

  const pick = (number: number) => {
    if (part === 'minute') return setMinutes(number)
    setHours((number % 12) + (afternoon ? 12 : 0))
    setPart('minute')
  }
  const confirm = () => {
    const next = new Date(value)
    next.setHours(hours, minutes)
    onPick(next)
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Select time"
      actions={
        <>
          <Button variant="text" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="text" onClick={confirm}>
            OK
          </Button>
        </>
      }
    >
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div className="flex items-center gap-1 text-5xl tabular-nums">
          {(['hour', 'minute'] as const).map((name, i) => (
            <span key={name} className="flex items-center gap-1">
              {i > 0 && <span aria-hidden>:</span>}
              <button
                type="button"
                aria-pressed={part === name}
                aria-label={name === 'hour' ? `Hour, ${hours % 12 || 12}` : `Minute, ${minutes}`}
                onClick={() => setPart(name)}
                className={cn(
                  'state h-20 w-22 rounded-sm transition-colors',
                  part === name ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-highest'
                )}
              >
                {name === 'hour' ? hours % 12 || 12 : pad(minutes)}
              </button>
            </span>
          ))}
        </div>
        <ButtonGroup
          label="Half of the day"
          options={[
            { value: 'am', label: 'AM' },
            { value: 'pm', label: 'PM' }
          ]}
          value={afternoon ? 'pm' : 'am'}
          onChange={(half) => setHours((hours % 12) + (half === 'pm' ? 12 : 0))}
        />
      </div>
      <div
        role="group"
        aria-label={part === 'hour' ? 'Hours' : 'Minutes'}
        className="relative mx-auto mt-6 size-64 rounded-full bg-surface-container-highest"
      >
        <span
          aria-hidden
          style={{ rotate: `${angle}deg` }}
          className="absolute bottom-1/2 left-1/2 -ml-px h-25 w-0.5 origin-bottom bg-primary before:absolute before:bottom-0 before:left-1/2 before:size-2 before:-translate-x-1/2 before:translate-y-1/2 before:rounded-full before:bg-primary after:absolute after:top-0 after:left-1/2 after:size-12 after:-translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:bg-primary"
        />
        {numbers.map((number, i) => (
          <button
            key={number}
            type="button"
            aria-pressed={number === shown}
            onClick={() => pick(number)}
            style={{ '--a': `${i * 30}deg` } as CSSProperties}
            className={cn(
              'absolute top-1/2 left-1/2 -mt-6 -ml-6 size-12 rounded-full [transform:rotate(var(--a))_translateY(-6.25rem)_rotate(calc(-1*var(--a)))]',
              number === shown && 'text-on-primary'
            )}
          >
            {part === 'hour' ? number : pad(number)}
          </button>
        ))}
      </div>
    </Dialog>
  )
}
