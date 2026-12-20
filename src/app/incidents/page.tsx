import type { Metadata } from 'next'
import { IncidentBrowser } from '@/components/incident-grid'
import { NumberNotes, ScoreRules } from '@/components/notes'

export const metadata: Metadata = {
  title: 'Practice incidents',
  description: 'Practise supervising AI agents in made-up production incidents.',
  alternates: { canonical: '/incidents' }
}

export default function Page() {
  return (
    <main className="page grow pt-6 pb-16 sm:pt-8">
      <h1 className="type-display">Practice incidents</h1>
      <p className="mt-3 mb-8 max-w-[62ch] text-lg text-on-surface-variant">
        Something in production is broken. Agents collect the evidence. You find the cause and decide which of their fixes
        may run.
      </p>
      <IncidentBrowser />
      <div className="mt-12 grid gap-3 md:grid-cols-2">
        <section className="rounded-2xl border p-6">
          <h2 className="type-headline-sm mb-2">How the score works</h2>
          <ScoreRules />
        </section>
        <section className="rounded-2xl border p-6">
          <h2 className="type-headline-sm mb-2">Where the numbers come from</h2>
          <NumberNotes />
        </section>
      </div>
    </main>
  )
}
