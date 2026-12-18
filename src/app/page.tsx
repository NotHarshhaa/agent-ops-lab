import Image from 'next/image'
import { Hand, Search, Wrench } from 'lucide-react'
import { Lab } from '@/components/lab'
import { ThemeToggle } from '@/components/theme-toggle'
import { APPROVAL_SECONDS, BASE_CONTEXT, POINTS, PRICE } from '@/lib/simulate'

const STEPS = [
  { icon: Search, title: 'Agents investigate', detail: 'They read logs, metrics and recent changes' },
  { icon: Hand, title: 'You decide', detail: 'Risky actions wait for your approval' },
  { icon: Wrench, title: 'You see what happens', detail: 'Good and bad calls both have results' }
]

const PATTERNS = [
  {
    title: 'Specialists',
    detail: 'Each agent has one job and a short context, so it reads less. Handing work over takes extra calls.'
  },
  {
    title: 'A second opinion',
    detail: 'A reviewer that didn’t suggest the action checks it against the evidence before you see it.'
  },
  {
    title: 'Hard limits',
    detail: 'Some actions are never allowed. A rule outside the model blocks them, whatever the agent decides.'
  },
  {
    title: 'Human approval',
    detail: 'Agents can look around freely. Anything that changes production waits for a person to approve it.'
  }
]

const NUMBERS = [
  'Every model call sends the agent’s whole conversation again, so input grows with each step.',
  `A specialist starts with ${BASE_CONTEXT.specialist.toLocaleString('en')} tokens of instructions and tools. One agent doing everything starts with ${BASE_CONTEXT.solo.toLocaleString('en')}.`,
  `Cost uses example prices of $${PRICE.input} per million input tokens and $${PRICE.output} per million output tokens, without caching.`,
  `Each approval adds ${APPROVAL_SECONDS} seconds to the clock.`,
  `The score starts at 100. Each risky action that runs costs ${POINTS.riskyAction} points, and an unresolved incident costs ${POINTS.unresolved}.`
]

const SITES = [
  { label: 'Portfolio', url: 'https://harshhaareddy.com' },
  { label: 'MCP Playground', url: 'https://mcp.harshhaareddy.com' },
  { label: 'CV', url: 'https://cv.harshhaareddy.com' },
  { label: 'Blog', url: 'https://blog.harshhaareddy.com' },
  { label: 'Links', url: 'https://links.harshhaareddy.com' }
]

const navClass =
  'inline-flex h-11 items-center rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'

export default function Page() {
  return (
    <>
      <header className="sticky top-0 z-50 bg-background/85 backdrop-blur-md">
        <div className="site-shell flex h-16 items-center justify-between gap-4">
          <a href="#top" className="flex min-h-11 items-center gap-2.5 font-heading text-lg font-semibold">
            <Image src="/logo.svg" alt="" width={28} height={28} priority className="size-7" />
            Agent Ops Lab
          </a>
          <div className="flex items-center gap-1">
            <nav aria-label="Primary" className="flex max-sm:hidden">
              <a href="#lab" className={navClass}>
                Incidents
              </a>
              <a href="#how" className={navClass}>
                How it works
              </a>
              <a href="https://harshhaareddy.com" className={navClass}>
                Portfolio
              </a>
            </nav>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="top" className="site-shell scroll-mt-16 space-y-14 pt-2 pb-14 sm:space-y-20">
        <section className="panel grid gap-10 rounded-3xl p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-center lg:gap-14 lg:p-14">
          <div className="min-w-0">
            <h1 className="max-w-[16ch] text-4xl leading-[1.05] font-semibold sm:text-6xl">
              Put AI agents on call and see what they do
            </h1>
            <p className="mt-5 max-w-[56ch] text-lg text-muted-foreground">
              Something in production is broken. Watch a team of agents find the cause, then decide which of their fixes
              are safe to run.
            </p>
            <a href="#lab" className="button mt-8">
              Choose an incident
            </a>
            <p className="mt-5 max-w-[56ch] text-sm text-muted-foreground">
              This is a scripted simulation. No AI model is called and no real system is touched.
            </p>
          </div>
          <ol aria-label="How a run goes" className="group-list">
            {STEPS.map(({ icon: Icon, title, detail }) => (
              <li key={title} className="flex items-center gap-4 p-4">
                <span className="flex size-13 shrink-0 items-center justify-center bg-primary text-primary-foreground shape-cookie">
                  <Icon aria-hidden className="size-6" />
                </span>
                <div>
                  <p className="text-lg leading-snug font-medium">{title}</p>
                  <p className="text-muted-foreground">{detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <Lab />

        <section id="how" aria-labelledby="how-title" className="scroll-mt-20">
          <h2 id="how-title" className="text-3xl font-semibold sm:text-4xl">
            What keeps the agents safe
          </h2>
          <dl className="mt-6 grid gap-3 tone-cycle sm:grid-cols-2 lg:grid-cols-4">
            {PATTERNS.map(({ title, detail }) => (
              <div key={title} className="p-6">
                <dt className="text-xl font-semibold">{title}</dt>
                <dd className="mt-1.5">{detail}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-3 rounded-2xl bg-card p-6 sm:p-8">
            <h3 className="text-xl font-semibold">Where the numbers come from</h3>
            <p className="mt-2 max-w-[70ch] text-muted-foreground">
              Each incident follows a written script with several endings. Step times and output sizes are realistic
              estimates, and the totals are worked out from them, so treat them as a guide to how agent systems behave,
              not as measurements.
            </p>
            <ul className="mt-4 max-w-[75ch] list-disc space-y-1.5 pl-5 marker:text-primary">
              {NUMBERS.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="site-shell">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border py-6 text-muted-foreground">
          <p>Built by Harshhaa Vardhan Reddy</p>
          <ul className="flex flex-wrap gap-x-5">
            {SITES.map(({ label, url }) => (
              <li key={url}>
                <a href={url} className="inline-flex min-h-11 items-center hover:text-foreground hover:underline">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </>
  )
}
