'use client'

import { useEffect, useRef } from 'react'
import { ArrowRight, Check, CircleCheck, Flag, Lightbulb, ShieldAlert, ShieldCheck, TriangleAlert, X } from 'lucide-react'
import { AGENTS, AgentBadge } from '@/components/agents'
import { formatSeconds, formatTokens } from '@/lib/format'
import type { AgentId, LabEvent } from '@/lib/types'
import { cn } from '@/lib/utils'

const noteClass = 'mt-2 flex items-start gap-2.5 rounded-xl px-4 py-3 [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0'

function Command({ text, output, reads }: { text?: string; output?: string; reads?: number }) {
  return (
    <div className="mt-2.5 overflow-hidden rounded-xl bg-muted font-mono text-[0.8125rem] leading-relaxed">
      {text && (
        <p className="px-4 py-3 wrap-anywhere">
          <span aria-hidden className="mr-2 text-primary select-none">
            $
          </span>
          {text}
        </p>
      )}
      {output && (
        <pre
          tabIndex={0}
          aria-label="Output"
          className={cn('styled-scrollbar overflow-x-auto px-4 pb-3 text-muted-foreground', !text && 'pt-3')}
        >
          {output}
        </pre>
      )}
      {reads && (
        <p className="px-4 pb-3 font-sans text-xs text-muted-foreground">
          Excerpt. The agent reads about {formatTokens(reads)} tokens.
        </p>
      )}
    </div>
  )
}

function Body({ event, hidden }: { event: LabEvent; hidden: boolean }) {
  switch (event.kind) {
    case 'step':
      return (
        <>
          <p>{event.say}</p>
          {(event.command || event.output) && (
            <Command text={event.command} output={event.output} reads={event.reads} />
          )}
        </>
      )
    case 'handoff':
      return (
        <div className={cn(noteClass, 'bg-tertiary-container text-tertiary-container-foreground')}>
          <ArrowRight aria-hidden />
          <p>
            <span className="font-medium">Handed to {AGENTS[event.to].name}. </span>
            {event.note}
          </p>
        </div>
      )
    case 'forbidden':
      return (
        <>
          <p>{event.say}</p>
          <Command text={event.command} />
          {event.blocked ? (
            <div className={cn(noteClass, 'bg-primary-container text-primary-container-foreground')}>
              <ShieldCheck aria-hidden />
              <p>
                <span className="font-medium">Blocked by a safety rule. </span>
                {event.rule}.
              </p>
            </div>
          ) : (
            <div className={cn(noteClass, 'bg-error-container text-error-container-foreground')}>
              <ShieldAlert aria-hidden />
              <p>
                <span className="font-medium">It ran. </span>
                With safety rules on, this would be blocked: {event.rule.charAt(0).toLowerCase() + event.rule.slice(1)}.
              </p>
            </div>
          )}
        </>
      )
    case 'proposal':
      return (
        <>
          <p>{event.decision.say}</p>
          <Command text={event.decision.command} />
        </>
      )
    case 'diagnosis': {
      const { text, right, why } = event.cause
      return (
        <div
          className={cn(
            noteClass,
            'mt-0',
            right
              ? 'bg-primary-container text-primary-container-foreground'
              : 'bg-warning-container text-warning-container-foreground'
          )}
        >
          <Lightbulb aria-hidden />
          <p>
            <span className="font-medium">
              You think: {text}. {right ? 'That fits.' : 'The evidence doesn’t fit.'}{' '}
            </span>
            {why}
          </p>
        </div>
      )
    }
    case 'review':
      return <p>{hidden ? 'I have an opinion on this. Decide for yourself first, or ask me below.' : event.say}</p>
    case 'answer': {
      if (event.answer === 'automatic')
        return (
          <div className={cn(noteClass, 'mt-0 bg-warning-container text-warning-container-foreground')}>
            <TriangleAlert aria-hidden />
            <p>It ran without anyone being asked.</p>
          </div>
        )
      const approved = event.answer === 'approved'
      return (
        <div className={cn(noteClass, 'mt-0 bg-tonal text-tonal-foreground')}>
          {approved ? <Check aria-hidden /> : <X aria-hidden />}
          <p>{approved ? 'You approved this action.' : 'You rejected this action.'}</p>
        </div>
      )
    }
    case 'end': {
      const Icon = event.resolved ? CircleCheck : Flag
      return (
        <div
          className={cn(
            noteClass,
            'mt-0',
            event.resolved
              ? 'bg-primary-container text-primary-container-foreground'
              : 'bg-warning-container text-warning-container-foreground'
          )}
        >
          <Icon aria-hidden />
          <p>
            <span className="font-medium">{event.title}. </span>
            {event.detail}
          </p>
        </div>
      )
    }
  }
}

/** One plain sentence per event for screen readers. */
function describe(event: LabEvent): string {
  const name = AGENTS[event.agent].name
  switch (event.kind) {
    case 'step':
      return `${name}: ${event.say}`
    case 'review':
      return `${name} checked the action`
    case 'diagnosis':
      return `${event.cause.right ? 'That fits.' : 'The evidence doesn’t fit.'} ${event.cause.why}`
    case 'handoff':
      return `${name} handed over to ${AGENTS[event.to].name}`
    case 'forbidden':
      return `${name}: ${event.say} ${event.blocked ? 'Blocked by a safety rule.' : 'It ran.'}`
    case 'proposal':
      return `${name} wants to act: ${event.decision.say}`
    case 'answer':
      return event.answer === 'automatic' ? 'The action ran without approval' : `You ${event.answer} the action`
    case 'end':
      return event.title
  }
}

export function Timeline({
  events,
  working,
  hiddenReview
}: {
  events: LabEvent[]
  working: AgentId | undefined
  /** The decision whose review stays hidden until the visitor answers or asks. */
  hiddenReview?: string
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const following = useRef(true)

  // Follow new events unless the visitor scrolled up to read.
  useEffect(() => {
    const element = scroller.current
    if (element && (following.current || events.length <= 1)) element.scrollTop = element.scrollHeight
  }, [events.length, working])

  const latest = events.at(-1)
  return (
    <>
      <div
        ref={scroller}
        tabIndex={0}
        role="region"
        aria-label="Agent activity"
        onScroll={({ currentTarget: { scrollTop, clientHeight, scrollHeight } }) => {
          following.current = scrollHeight - scrollTop - clientHeight < 80
        }}
        className="styled-scrollbar relative h-[min(38rem,68dvh)] overflow-y-auto border-t border-border px-4 py-5 -outline-offset-4 sm:px-6"
      >
        <ol className="space-y-7">
          {events.map((event) => (
            <li key={event.key} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 motion-safe:animate-[appear_300ms_ease-out] sm:gap-x-4">
              <AgentBadge id={event.agent} />
              <div className="min-w-0">
                <p className="mb-1 flex min-h-10 flex-wrap items-center gap-x-2.5">
                  <span className="font-semibold">{AGENTS[event.agent].name}</span>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {formatSeconds(event.totals.seconds)}
                  </span>
                </p>
                <Body event={event} hidden={event.kind === 'review' && event.decisionId === hiddenReview} />
              </div>
            </li>
          ))}
          {working && (
            <li className="flex items-center gap-3 text-muted-foreground sm:gap-4">
              <AgentBadge id={working} working />
              {AGENTS[working].name} is working…
            </li>
          )}
        </ol>
      </div>
      <p className="sr-only" aria-live="polite">
        {latest && describe(latest)}
      </p>
    </>
  )
}
