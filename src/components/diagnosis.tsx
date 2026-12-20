import { useState, type FormEvent } from 'react'
import { Icon } from '@/components/m3/icon'
import type { Cause } from '@/lib/types'

export function DiagnosisQuestion({ causes, onAnswer }: { causes: Cause[]; onAnswer: (index: number) => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (picked !== null) onAnswer(picked)
  }
  return (
    <form
      onSubmit={submit}
      aria-labelledby="diagnosis-title"
      className="rounded-2xl bg-primary-container p-5 text-on-primary-container sm:p-7"
    >
      <h3 id="diagnosis-title" className="type-headline-sm flex items-center gap-4">
        <span className="shape-sunny grid size-14 shrink-0 place-items-center bg-primary text-on-primary">
          <Icon name="lightbulb_fill" />
        </span>
        What do you think the cause is?
      </h3>
      <p className="mt-3">Read the evidence above, then pick one.</p>
      <div role="radiogroup" aria-labelledby="diagnosis-title" className="list mt-4 text-on-surface">
        {causes.map(({ text }, i) => (
          <label key={text} className="state flex min-h-14 cursor-pointer items-center gap-4 px-4 py-3">
            <input type="radio" name="cause" checked={picked === i} onChange={() => setPicked(i)} className="radio" />
            {text}
          </label>
        ))}
      </div>
      <button type="submit" disabled={picked === null} className="btn btn-lg btn-filled state mt-5 max-sm:w-full">
        Submit answer
      </button>
    </form>
  )
}
