import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Checker } from '@/components/checker'
import { IncidentGrid } from '@/components/incident-grid'

export default function Page() {
  return (
    <main className="site-shell space-y-16 pb-16 sm:space-y-20">
      <section className="panel rounded-3xl p-5 sm:p-8 lg:p-10">
        <h1 className="max-w-[22ch] text-4xl leading-[1.05] font-semibold sm:text-5xl">
          Check a command before your AI agent runs it
        </h1>
        <p className="mt-4 mb-7 max-w-[62ch] text-lg text-muted-foreground">
          See what it changes, whether you can undo it, and what’s safer. It knows Kubernetes, Terraform, AWS, SQL, Git,
          Docker and the shell.
        </p>
        <Checker />
      </section>

      <section aria-labelledby="more-title">
        <h2 id="more-title" className="text-3xl font-semibold sm:text-4xl">
          Put the same checks on your agent
        </h2>
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          <Link
            href="/guardrails"
            className="group flex flex-col rounded-2xl bg-primary-container p-6 text-primary-container-foreground transition-[border-radius] duration-200 hover:rounded-3xl sm:p-8"
          >
            <span className="font-heading text-2xl font-semibold">Build guardrails</span>
            <span className="mt-2 max-w-[48ch] grow">
              Choose what to block and what needs a yes. Download a Claude Code hook, an AGENTS.md file, and read-only
              access for Kubernetes, AWS and PostgreSQL.
            </span>
            <span className="mt-6 flex items-center gap-2 font-medium">
              Choose your rules
              <ArrowRight aria-hidden className="size-5 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
          <Link
            href="/cost"
            className="group flex flex-col rounded-2xl bg-tertiary-container p-6 text-tertiary-container-foreground transition-[border-radius] duration-200 hover:rounded-3xl sm:p-8"
          >
            <span className="font-heading text-2xl font-semibold">Estimate the cost</span>
            <span className="mt-2 max-w-[48ch] grow">
              An agent sends its whole conversation with every step. See what a task and a month cost, and what makes it
              cheaper.
            </span>
            <span className="mt-6 flex items-center gap-2 font-medium">
              Open the calculator
              <ArrowRight aria-hidden className="size-5 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        </div>
      </section>

      <section aria-labelledby="practice-title">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h2 id="practice-title" className="text-3xl font-semibold sm:text-4xl">
              Practise on a broken system
            </h2>
            <p className="mt-2 max-w-[62ch] text-muted-foreground">
              Agents investigate a made-up outage. You find the cause and decide which fixes may run.
            </p>
          </div>
          <Link href="/incidents" className="button button-tonal">
            All incidents
          </Link>
        </div>
        <div className="mt-6">
          <IncidentGrid limit={3} />
        </div>
      </section>
    </main>
  )
}
