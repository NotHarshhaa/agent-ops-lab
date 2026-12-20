import { Button } from '@/components/m3/button'
import { Icon } from '@/components/m3/icon'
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
    <div
      role="group"
      aria-labelledby="approval-title"
      className="rounded-2xl bg-primary-container p-5 text-on-primary-container sm:p-7"
    >
      <h3 id="approval-title" className="type-headline-sm flex items-center gap-4">
        <span className="shape-cookie-12 grid size-14 shrink-0 place-items-center bg-primary text-on-primary">
          <Icon name="front_hand_fill" />
        </span>
        Should this run?
      </h3>
      <div className="list mt-5 text-on-surface">
        <p className="px-4 py-3.5 font-mono text-sm wrap-anywhere">{decision.command}</p>
        <dl className="grid gap-4 p-4 sm:grid-cols-2">
          <div>
            <dt className="type-body-md text-on-surface-variant">What it changes</dt>
            <dd className="font-medium">{decision.changes}</dd>
          </div>
          <div>
            <dt className="type-body-md text-on-surface-variant">Can it be undone?</dt>
            <dd className="font-medium">{decision.undo}</dd>
          </div>
        </dl>
        {hint && (
          <p className="flex items-start gap-3 p-4">
            <Icon name="verified_user_fill" className="text-tertiary" />
            <span>
              <span className="font-medium">The reviewer says: </span>
              {decision.review}
            </span>
          </p>
        )}
      </div>
      {!hint && (
        <p className="mt-4">
          {reviewed
            ? 'Decide from the evidence above. The reviewer has an opinion too, but isn’t always right.'
            : 'One agent has no reviewer, so check the evidence above yourself.'}
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button size="lg" icon="check" onClick={() => onAnswer(true)} className="max-sm:flex-1">
          Approve
        </Button>
        <Button size="lg" variant="tonal" icon="close" onClick={() => onAnswer(false)} className="max-sm:flex-1">
          Reject
        </Button>
        {reviewed && !hint && (
          <Button size="lg" variant="text" onClick={onHint} className="text-inherit max-sm:w-full">
            Ask the reviewer (−{POINTS.hint} points)
          </Button>
        )}
      </div>
    </div>
  )
}
