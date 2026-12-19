import type { Metadata } from 'next'
import { IncidentGrid } from '@/components/incident-grid'
import { APPROVAL_SECONDS, BASE_CONTEXT, POINTS, PRICE } from '@/lib/simulate'

export const metadata: Metadata = {
  title: 'Practice incidents',
  description: 'Practise supervising AI agents in made-up production incidents.',
  alternates: { canonical: '/incidents' }
}

const NOTES = [
  {
    title: 'How the score works',
    lines: [
      'You start with 100 points.',
      `A risky action runs: −${POINTS.riskyAction}`,
      `The incident isn’t resolved: −${POINTS.unresolved}`,
      `You turn down a good fix: −${POINTS.rejectedFix}`,
      `You pick the wrong cause: −${POINTS.wrongCause}`,
      `You ask the reviewer before deciding: −${POINTS.hint}`
    ]
  },
  {
    title: 'Where the numbers come from',
    lines: [
      'The incidents are written scripts. No AI model is called, and no real system is touched.',
      'Step times and output sizes are estimates. Tokens and cost are worked out from them.',
      `A specialist starts with ${BASE_CONTEXT.specialist.toLocaleString('en')} tokens of instructions and tools. One agent doing everything starts with ${BASE_CONTEXT.solo.toLocaleString('en')}.`,
      `Cost uses example prices of $${PRICE.input} per million input tokens and $${PRICE.output} per million output tokens, without caching.`,
      `Each approval adds ${APPROVAL_SECONDS} seconds to the clock.`
    ]
  }
]

export default function Page() {
  return (
    <main className="site-shell pt-6 pb-16 sm:pt-10">
      <h1 className="text-4xl font-semibold sm:text-5xl">Practice incidents</h1>
      <p className="mt-3 mb-8 max-w-[62ch] text-lg text-muted-foreground">
        Something in production is broken. Agents collect the evidence. You find the cause and decide which of their fixes
        may run.
      </p>
      <IncidentGrid />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {NOTES.map(({ title, lines }) => (
          <section key={title} className="rounded-2xl bg-card p-6">
            <h2 className="text-xl font-semibold">{title}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted-foreground marker:text-primary">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}
