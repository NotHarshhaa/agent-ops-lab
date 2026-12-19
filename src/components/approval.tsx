import { Check, Hand, ShieldCheck, X } from 'lucide-react'
import { POINTS } from '@/lib/simulate'
import type { Decision } from '@/lib/types'

export function Approval({
  decision,
  reviewed,
  hint,
  onHint,
  onAnswer
}: {
  decision: Decision
  /** Whether the team has a reviewer. */
  reviewed: boolean
  /** Whether the visitor asked for the reviewer's opinion. */
  hint: boolean
  onHint: () => void
  onAnswer: (approved: boolean) => void
}) {
  return (
    <div role="group" aria-labelledby="approval-title" className="panel rounded-2xl p-5 sm:p-7">
      <h3 id="approval-title" className="flex items-center gap-3 text-xl font-semibold sm:text-2xl">
        <span className="grid size-11 shrink-0 place-items-center bg-primary text-primary-foreground shape-cookie">
          <Hand aria-hidden className="size-5" />
        </span>
        Should this run?
      </h3>
      <p className="mt-4 rounded-xl bg-card px-4 py-3 font-mono text-sm wrap-anywhere">{decision.command}</p>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-muted-foreground">What it changes</dt>
          <dd className="font-medium">{decision.changes}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Can it be undone?</dt>
          <dd className="font-medium">{decision.undo}</dd>
        </div>
      </dl>
      {hint ? (
        <p className="mt-4 flex items-start gap-3 rounded-xl bg-card px-4 py-3">
          <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>
            <span className="font-medium">The reviewer says: </span>
            {decision.review}
          </span>
        </p>
      ) : (
        <p className="mt-4 text-muted-foreground">
          {reviewed
            ? 'Decide from the evidence above. The reviewer has an opinion too, but isn’t always right.'
            : 'One agent has no reviewer, so check the evidence above yourself.'}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => onAnswer(true)} className="button max-sm:flex-1">
          <Check aria-hidden />
          Approve
        </button>
        <button type="button" onClick={() => onAnswer(false)} className="button button-tonal max-sm:flex-1">
          <X aria-hidden />
          Reject
        </button>
        {reviewed && !hint && (
          <button
            type="button"
            onClick={onHint}
            className="state-layer min-h-12 rounded-3xl px-5 font-medium max-sm:w-full"
          >
            Ask the reviewer (−{POINTS.hint} points)
          </button>
        )}
      </div>
    </div>
  )
}
