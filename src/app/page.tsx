import Link from 'next/link'
import { Checker } from '@/components/checker'
import { IncidentCarousel } from '@/components/incident-grid'
import { buttonClass } from '@/components/m3/button'
import { Icon, type IconName } from '@/components/m3/icon'
import { cn } from '@/lib/utils'

type Tool = { href: string; title: string; text: string; action: string; icon: IconName; card: string; mark: string }

const TOOLS: Tool[] = [
  {
    href: '/guardrails',
    title: 'Build guardrails',
    text: 'Choose what to block and what needs a yes. Download a Claude Code hook, an AGENTS.md file, and read-only access for Kubernetes, AWS and PostgreSQL.',
    action: 'Choose your rules',
    icon: 'shield_fill',
    card: 'bg-secondary-container text-on-secondary-container',
    mark: 'shape-clover bg-secondary text-on-secondary'
  },
  {
    href: '/cost',
    title: 'Estimate the cost',
    text: 'An agent sends its whole conversation with every step. See what a task and a month cost, and what makes it cheaper.',
    action: 'Open the calculator',
    icon: 'calculate_fill',
    card: 'bg-tertiary-container text-on-tertiary-container',
    mark: 'shape-cookie-9 bg-tertiary text-on-tertiary'
  }
]

export default function Page() {
  return (
    <main className="page grow space-y-16 pb-16 sm:space-y-20">
      <section>
        <div className="relative overflow-hidden rounded-4xl bg-primary-container px-6 py-9 text-on-primary-container sm:px-10 sm:py-12">
          <Shapes />
          <h1 className="type-display relative max-w-[17ch]">Check a command before your AI agent runs it</h1>
          <p className="relative mt-4 max-w-[54ch] text-lg">
            See what it changes, whether you can undo it, and what’s safer. It knows Kubernetes, Terraform, AWS, SQL,
            Git, Docker and the shell.
          </p>
        </div>
        <Checker />
      </section>

      <section aria-labelledby="more-title">
        <h2 id="more-title" className="type-headline-lg">
          Put the same checks on your agent
        </h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {TOOLS.map(({ href, title, text, action, icon, card, mark }) => (
            <Link key={href} href={href} className={cn('state group flex flex-col rounded-2xl p-6 sm:p-8', card)}>
              <span className={cn('grid size-18 place-items-center', mark)}>
                <Icon name={icon} className="size-8" />
              </span>
              <span className="type-headline-sm mt-6">{title}</span>
              <span className="mt-2 max-w-[48ch] grow">{text}</span>
              <span className="type-label-lg mt-6 flex items-center gap-2">
                {action}
                <Icon name="arrow_forward" className="size-5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="practice-title">
        <IncidentCarousel
          title={
            <div>
              <h2 id="practice-title" className="type-headline-lg">
                Practise on a broken system
              </h2>
              <p className="mt-2 max-w-[62ch] text-on-surface-variant">
                Agents investigate a made-up outage. You find the cause and decide which fixes may run.
              </p>
            </div>
          }
        />
        <Link href="/incidents" className={buttonClass({ variant: 'outlined' }, 'mt-5')}>
          See all incidents
        </Link>
      </section>
    </main>
  )
}

/** Expressive shapes beside the headline. */
function Shapes() {
  return (
    <div aria-hidden className="absolute inset-y-0 right-0 w-96 max-lg:hidden">
      <span className="shape-pill absolute right-4 bottom-4 size-24 bg-secondary" />
      <span className="shape-clover absolute top-6 right-64 size-20 bg-tertiary" />
      <span className="shape-cookie-12 absolute top-1/2 right-16 size-56 -translate-y-1/2 bg-primary motion-safe:animate-[spin_60s_linear_infinite]" />
      <Icon name="terminal" className="absolute top-1/2 right-32 size-24 -translate-y-1/2 text-on-primary" />
    </div>
  )
}
