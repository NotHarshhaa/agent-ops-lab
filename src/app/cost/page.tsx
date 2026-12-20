import type { Metadata } from 'next'
import { CostCalculator } from '@/components/cost-calculator'

export const metadata: Metadata = {
  title: 'What an AI agent costs',
  description: 'Estimate what an AI agent costs per task and per month, and see what makes it cheaper.',
  alternates: { canonical: '/cost' }
}

export default function Page() {
  return (
    <main className="page grow pt-6 pb-16 sm:pt-8">
      <h1 className="type-display">What will an agent cost?</h1>
      <p className="mt-3 max-w-[62ch] text-lg text-on-surface-variant">
        Every step sends the whole conversation again, so a long task costs more per step than a short one.
      </p>
      <CostCalculator />
    </main>
  )
}
