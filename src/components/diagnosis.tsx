import { Lightbulb } from 'lucide-react'
import type { Cause } from '@/lib/types'

export function DiagnosisQuestion({ causes, onAnswer }: { causes: Cause[]; onAnswer: (index: number) => void }) {
  return (
    <div role="group" aria-labelledby="diagnosis-title" className="panel rounded-2xl p-5 sm:p-7">
      <h3 id="diagnosis-title" className="flex items-center gap-3 text-xl font-semibold sm:text-2xl">
        <span className="grid size-11 shrink-0 place-items-center bg-primary text-primary-foreground shape-cookie">
          <Lightbulb aria-hidden className="size-5" />
        </span>
        What do you think the cause is?
      </h3>
      <p className="mt-3 text-muted-foreground">Read the evidence above, then pick one.</p>
      <div className="group-list mt-4">
        {causes.map(({ text }, i) => (
          <button
            key={text}
            type="button"
            onClick={() => onAnswer(i)}
            className="min-h-14 px-5 py-3.5 text-left font-medium hover:bg-muted"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}
