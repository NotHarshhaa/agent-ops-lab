'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { CircleAlert, FastForward, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { AGENTS, AgentBadge } from '@/components/agents'
import { Approval } from '@/components/approval'
import { ButtonGroup } from '@/components/button-group'
import { Scorecard } from '@/components/scorecard'
import { Timeline } from '@/components/timeline'
import { formatCost, formatSeconds, formatTokens } from '@/lib/format'
import { INCIDENTS } from '@/lib/incidents'
import { simulate } from '@/lib/simulate'
import type { AgentId, Choices, Config, Tone } from '@/lib/types'
import { cn } from '@/lib/utils'

const TEAM: AgentId[] = ['triage', 'investigator', 'tracker', 'fixer', 'reviewer']
const TONES: Record<Tone, string> = {
  bad: 'bg-error-container text-error-container-foreground',
  warn: 'bg-warning-container text-warning-container-foreground',
  good: 'bg-primary-container text-primary-container-foreground'
}
const STEP_MS = { normal: 1500, fast: 450 }

const scrollTo = (element: HTMLElement | null, block: ScrollLogicalPosition) => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block })
}

export function Lab() {
  const [incidentId, setIncidentId] = useState(INCIDENTS[0].id)
  const [config, setConfig] = useState<Config>({ team: true, safety: true })
  const [choices, setChoices] = useState<Choices>({})
  /** How many events are on screen. Null until the visitor starts a run. */
  const [shown, setShown] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const [fast, setFast] = useState(false)
  const runRef = useRef<HTMLDivElement>(null)
  const actionRef = useRef<HTMLDivElement>(null)

  const incident = INCIDENTS.find(({ id }) => id === incidentId) ?? INCIDENTS[0]
  const run = useMemo(() => simulate(incident, config, choices), [incident, config, choices])

  const started = shown !== null
  const caughtUp = shown !== null && shown >= run.events.length
  const events = run.events.slice(0, shown ?? 0)
  const latest = events.at(-1)
  const vital = latest?.vital ?? incident.vital
  const totals = latest?.totals
  const waiting = caughtUp ? run.waiting : null
  const result = caughtUp ? run.result : null
  const working = started && !caughtUp && !paused ? run.events[events.length]?.agent : undefined

  useEffect(() => {
    if (!started || caughtUp || paused) return
    const timer = setTimeout(() => setShown((n) => (n ?? 0) + 1), fast ? STEP_MS.fast : STEP_MS.normal)
    return () => clearTimeout(timer)
  }, [started, caughtUp, paused, fast, shown])

  const needsVisitor = Boolean(waiting || result)
  useEffect(() => {
    if (needsVisitor) scrollTo(actionRef.current, result ? 'start' : 'nearest')
  }, [needsVisitor, waiting, result])

  const reset = () => {
    setShown(null)
    setChoices({})
    setPaused(false)
  }
  const start = () => {
    setChoices({})
    setPaused(false)
    setShown(0)
    requestAnimationFrame(() => scrollTo(runRef.current, 'start'))
  }
  const change = (next: Partial<Config>) => {
    setConfig((current) => ({ ...current, ...next }))
    reset()
  }

  const meters = [
    { label: 'Time', value: formatSeconds(totals?.seconds ?? 0) },
    { label: 'Model calls', value: String(totals?.calls ?? 0) },
    { label: 'Tokens', value: formatTokens((totals?.tokensIn ?? 0) + (totals?.tokensOut ?? 0)) },
    { label: 'Example cost', value: formatCost(totals?.cost ?? 0) }
  ]

  return (
    <section id="lab" aria-labelledby="lab-title" className="scroll-mt-20">
      <h2 id="lab-title" className="text-3xl font-semibold sm:text-4xl">
        Choose an incident
      </h2>
      <div role="group" aria-label="Incident" className="mt-6 grid gap-3 md:grid-cols-3">
        {INCIDENTS.map(({ id, title, summary, system }) => {
          const selected = id === incident.id
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                setIncidentId(id)
                reset()
              }}
              className={cn(
                'flex flex-col rounded-2xl p-6 text-left transition-[background-color,color,border-radius] duration-200',
                selected ? 'rounded-3xl bg-primary text-primary-foreground' : 'bg-card hover:bg-tonal'
              )}
            >
              <span className="text-sm font-medium opacity-80">{system}</span>
              <span className="mt-2 font-heading text-2xl leading-tight font-semibold">{title}</span>
              <span className="mt-2 opacity-90">{summary}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-3 grid gap-6 rounded-2xl bg-card p-5 sm:p-6 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
        <div>
          <p className="font-medium">Who works on it?</p>
          <p className="mt-0.5 mb-3 text-sm text-muted-foreground">
            {config.team ? 'Five specialists pass work to each other.' : 'One agent does every job alone.'}
          </p>
          <ButtonGroup
            label="Who works on it"
            options={[
              { value: 'team', label: 'Team of agents' },
              { value: 'solo', label: 'One agent' }
            ]}
            value={config.team ? 'team' : 'solo'}
            onChange={(value) => change({ team: value === 'team' })}
          />
        </div>
        <div>
          <p className="font-medium">Safety rules</p>
          <p className="mt-0.5 mb-3 text-sm text-muted-foreground">
            {config.safety ? 'Agents ask you before they change anything.' : 'Agents run whatever they decide.'}
          </p>
          <ButtonGroup
            label="Safety rules"
            options={[
              { value: 'on', label: 'On' },
              { value: 'off', label: 'Off' }
            ]}
            value={config.safety ? 'on' : 'off'}
            onChange={(value) => change({ safety: value === 'on' })}
          />
        </div>
        <button type="button" onClick={start} className="button">
          {started ? <RotateCcw aria-hidden /> : <Play aria-hidden />}
          {started ? 'Start again' : 'Start the incident'}
        </button>
      </div>

      {started && (
        <div ref={runRef} className="mt-10 scroll-mt-20">
          <div className="flex items-start gap-3 rounded-2xl bg-error-container p-5 text-error-container-foreground">
            <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
            <p className="min-w-0 wrap-anywhere">
              <span className="font-medium">Alert: </span>
              {incident.alert}
            </p>
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-[18rem_minmax(0,1fr)]">
            <aside aria-label="Run status" className="flex flex-col gap-3 lg:sticky lg:top-20 lg:self-start">
              <div className={cn('rounded-2xl p-5 transition-colors duration-500', TONES[vital.tone])}>
                <p className="text-sm">Right now</p>
                <p className="mt-1 text-xl leading-snug font-semibold">{vital.label}</p>
              </div>
              <dl className="group-list grid-cols-4 lg:grid-cols-2">
                {meters.map(({ label, value }) => (
                  <div key={label} className="flex flex-col-reverse justify-end px-2.5 py-3.5 max-lg:text-center lg:p-4">
                    <dt className="text-xs text-muted-foreground sm:text-sm">{label}</dt>
                    <dd className="font-semibold tabular-nums sm:text-xl">{value}</dd>
                  </div>
                ))}
              </dl>
              <ul aria-label="Agents" className="group-list max-lg:hidden">
                {(config.team ? TEAM : (['solo'] as const)).map((id) => (
                  <li
                    key={id}
                    className={cn('flex items-center gap-3 p-3.5 transition-colors', working === id && 'bg-tonal')}
                  >
                    <AgentBadge id={id} working={working === id} />
                    <div className="min-w-0">
                      <p className="leading-snug font-medium">{AGENTS[id].name}</p>
                      <p className="text-sm text-muted-foreground">
                        {working === id ? 'Working…' : AGENTS[id].job}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </aside>

            <div className="min-w-0 space-y-3">
              <div className="overflow-hidden rounded-2xl bg-card">
                <div className="flex min-h-16 flex-wrap items-center justify-between gap-2 px-5 py-2.5">
                  <h3 className="text-lg font-semibold">What the agents are doing</h3>
                  {!caughtUp && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPaused(!paused)}
                        className="button button-tonal min-h-11 px-4 text-sm"
                      >
                        {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
                        {paused ? 'Resume' : 'Pause'}
                      </button>
                      <button
                        type="button"
                        aria-pressed={fast}
                        onClick={() => setFast(!fast)}
                        aria-label="Play faster"
                        title="Play faster"
                        className={cn('button min-h-11 w-11 px-0', !fast && 'button-tonal')}
                      >
                        <FastForward aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShown(run.events.length)}
                        aria-label="Skip to the next decision or the end"
                        title="Skip to the next decision or the end"
                        className="button button-tonal min-h-11 w-11 px-0"
                      >
                        <SkipForward aria-hidden />
                      </button>
                    </div>
                  )}
                </div>
                <Timeline events={events} working={working} />
              </div>

              <div ref={actionRef} className="scroll-mt-20 scroll-mb-4">
                {waiting && (
                  <Approval
                    decision={waiting}
                    reviewed={config.team}
                    onAnswer={(approved) => setChoices({ ...choices, [waiting.id]: approved })}
                  />
                )}
              </div>
            </div>
          </div>

          {result && (
            <Scorecard incident={incident} config={config} choices={choices} events={events} result={result} onRestart={start} />
          )}
        </div>
      )}
    </section>
  )
}
