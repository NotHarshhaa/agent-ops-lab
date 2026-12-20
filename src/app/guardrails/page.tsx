import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Metadata } from 'next'
import { Guardrails } from '@/components/guardrails'

export const dynamic = 'force-static'
export const metadata: Metadata = {
  title: 'Guardrails for AI agents',
  description: 'Choose which commands an AI agent may run, then download a hook, an AGENTS.md file and read-only access.',
  alternates: { canonical: '/guardrails' }
}

export default async function Page() {
  // Read at build time, so the hook people download contains exactly the code this site runs.
  const engine = await readFile(path.join(process.cwd(), 'src/lib/guard/engine.mjs'), 'utf8')
  return (
    <main className="page grow pt-6 pb-16 sm:pt-8">
      <h1 className="type-display">Guardrails for your agent</h1>
      <p className="mt-3 max-w-[62ch] text-lg text-on-surface-variant">
        Decide what an agent may never do and what needs a yes from you. Then download the files that enforce it.
      </p>
      <Guardrails engine={engine} />
    </main>
  )
}
