import { Icon, type IconName } from '@/components/m3/icon'
import { APPROVAL_SECONDS, BASE_CONTEXT, POINTS, PRICE } from '@/lib/simulate'

const RULES: [IconName, string, number][] = [
  ['warning', 'A risky action runs', POINTS.riskyAction],
  ['flag', 'The incident isn’t resolved', POINTS.unresolved],
  ['close', 'You turn down a good fix', POINTS.rejectedFix],
  ['lightbulb', 'You pick the wrong cause', POINTS.wrongCause],
  ['verified_user', 'You ask the reviewer before deciding', POINTS.hint]
]

const NOTES: [IconName, string][] = [
  ['description', 'The incidents are written scripts. No AI model is called, and no real system is touched.'],
  ['schedule', 'Step times and output sizes are estimates. Tokens and cost are worked out from them.'],
  [
    'group',
    `A specialist starts with ${BASE_CONTEXT.specialist.toLocaleString('en')} tokens of instructions and tools. One agent doing everything starts with ${BASE_CONTEXT.solo.toLocaleString('en')}.`
  ],
  [
    'payments',
    `Cost uses example prices of $${PRICE.input} per million input tokens and $${PRICE.output} per million output tokens, without caching.`
  ],
  ['front_hand', `Each approval adds ${APPROVAL_SECONDS} seconds to the clock.`]
]

export function ScoreRules() {
  return (
    <>
      <p className="mb-2 text-on-surface-variant">You start with 100 points.</p>
      <ul className="divide-y">
        {RULES.map(([icon, text, points]) => (
          <li key={text} className="flex min-h-14 items-center gap-4 py-2">
            <Icon name={icon} className="text-on-surface-variant" />
            <span className="flex-1">{text}</span>
            <span className="type-title-md tabular-nums">−{points}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

export function NumberNotes() {
  return (
    <ul className="divide-y">
      {NOTES.map(([icon, text]) => (
        <li key={icon} className="flex min-h-14 items-center gap-4 py-2.5">
          <Icon name={icon} className="text-on-surface-variant" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  )
}
