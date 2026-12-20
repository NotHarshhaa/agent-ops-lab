'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AGENTS, AgentBadge } from '@/components/agents'
import { Approval } from '@/components/approval'
import { DiagnosisQuestion } from '@/components/diagnosis'
import { Button, IconButton } from '@/components/m3/button'
import { ButtonGroup } from '@/components/m3/button-group'
import { Dialog } from '@/components/m3/dialog'
import { Icon, type IconName } from '@/components/m3/icon'
import { LinearProgress } from '@/components/m3/progress'
import { ScoreRules } from '@/components/notes'
import { Scorecard } from '@/components/scorecard'
import { Timeline } from '@/components/timeline'
import { formatCost, formatSeconds, formatTokens } from '@/lib/format'
import { simulate } from '@/lib/simulate'
import { useScores } from '@/lib/store'
import type { AgentId, Answers, Config, Incident, Tone } from '@/lib/types'
import { cn } from '@/lib/utils'

const TEAM: AgentId[] = ['triage', 'investigator', 'tracker', 'fixer', 'reviewer']
const TONES: Record<Tone, { card: string; mark: string; icon: IconName }> = {
  bad: {
    card: 'bg-error-container text-on-error-container',
    mark: 'shape-cookie-12 bg-error text-on-error',
    icon: 'siren_fill'
  },
  warn: {
    card: 'bg-warning-container text-on-warning-container',
    mark: 'shape-sunny bg-warning text-on-warning',
    icon: 'warning_fill'
  },
  good: {
    card: 'bg-success-container text-on-success-container',
    mark: 'shape-cookie-9 bg-success text-on-success',
    icon: 'check'
  }
}
const NO_ANSWERS: Answers = { choices: {} }
const STEP_MS = { normal: 1500, fast: 450 }

const scrollTo = (element: HTMLElement | null, block: ScrollLogicalPosition) => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block })
}

export function Lab({ incident }: { incident: Incident }) {
  const [config, setConfig] = useState<Config>({ team: true, safety: true })
  const [answers, setAnswers] = useState(NO_ANSWERS)
  const [scores, setScores] = useScores()
  /** How many events are on screen. Null until the visitor starts a run. */
  const [shown, setShown] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const [fast, setFast] = useState(false)
  /** A setup the visitor picked during a run. It waits for them to confirm. */
  const [pending, setPending] = useState<Partial<Config> | null>(null)
  const [rules, setRules] = useState(false)
  /** The run waits while a dialog covers it. */
  const reading = pending !== null || rules
  const runRef = useRef<HTMLDivElement>(null)
  const actionRef = useRef<HTMLDivElement>(null)

  const run = useMemo(() => simulate(incident, config, answers), [incident, config, answers])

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
    if (!started || caughtUp || paused || reading) return
    const timer = setTimeout(() => setShown((n) => (n ?? 0) + 1), fast ? STEP_MS.fast : STEP_MS.normal)
    return () => clearTimeout(timer)
  }, [started, caughtUp, paused, reading, fast, shown])

  const needsVisitor = Boolean(waiting || result)
  useEffect(() => {
    if (needsVisitor) scrollTo(actionRef.current, result ? 'start' : 'nearest')
  }, [needsVisitor, waiting, result])

  // Only runs where the visitor decided something count as a score.
  const score = config.safety ? result?.score : undefined
  useEffect(() => {
    if (score !== undefined && score > (scores[incident.id] ?? -1)) setScores({ ...scores, [incident.id]: score })
  }, [score, scores, setScores, incident.id])

  const reset = () => {
    setShown(null)
    setAnswers(NO_ANSWERS)
    setPaused(false)
  }
  const start = () => {
    setAnswers(NO_ANSWERS)
    setPaused(false)
    setShown(0)
    requestAnimationFrame(() => scrollTo(runRef.current, 'start'))
  }
  const apply = (next: Partial<Config>) => {
    setConfig((current) => ({ ...current, ...next }))
    reset()
  }
  const change = (next: Partial<Config>) => {
    if (started && !result) setPending(next)
    else apply(next)
  }

  const tone = TONES[vital.tone]
  const meters: { label: string; icon: IconName; value: string }[] = [
    { label: 'Time', icon: 'schedule', value: formatSeconds(totals?.seconds ?? 0) },
    { label: 'Model calls', icon: 'bolt', value: String(totals?.calls ?? 0) },
    { label: 'Tokens', icon: 'token', value: formatTokens((totals?.tokensIn ?? 0) + (totals?.tokensOut ?? 0)) },
    { label: 'Example cost', icon: 'payments', value: formatCost(totals?.cost ?? 0) }
  ]

  return (
    <section aria-label="Run the incident" className="mt-8">
      <div className="grid gap-6 rounded-2xl bg-surface-container-low p-5 sm:p-6 lg:grid-cols-[auto_1fr_auto] lg:items-center lg:gap-10">
        <div>
          <p className="type-title-md">Who works on it?</p>
          <p className="type-body-md mt-0.5 mb-3 text-on-surface-variant">
            {config.team ? 'Five specialists pass work to each other.' : 'One agent does every job alone.'}
          </p>
          <ButtonGroup
            label="Who works on it"
            options={[
              { value: 'team', label: 'Team of agents' },
              { value: 'solo', label: 'One agent' }
            ]}
            value={config.team ? 'team' : 'solo'}
            onChange={(value) => {
              if ((value === 'team') !== config.team) change({ team: value === 'team' })
            }}
          />
        </div>
        <label className="flex cursor-pointer items-center justify-between gap-6 rounded-lg bg-surface-container-high px-5 py-4">
          <span>
            <span className="type-title-md block">Safety rules</span>
            <span className="type-body-md mt-0.5 block text-on-surface-variant">
              {config.safety
                ? 'Agents ask you before they change anything.'
                : 'Agents run whatever they decide, and you only watch.'}
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={config.safety}
            onChange={(event) => change({ safety: event.target.checked })}
            className="switch"
          />
        </label>
        <div className="flex flex-wrap items-center gap-2 lg:flex-col">
          <Button size="lg" icon={started ? 'restart_alt' : 'play_arrow'} onClick={start} className="max-sm:w-full">
            {started ? 'Start again' : 'Start the incident'}
          </Button>
          <Button variant="text" icon="info" onClick={() => setRules(true)}>
            How scoring works
          </Button>
        </div>
      </div>

      <Dialog sheet open={rules} onClose={() => setRules(false)} title="How the score works">
        <ScoreRules />
      </Dialog>
      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title="Start over?"
        icon="restart_alt"
        actions={
          <>
            <Button variant="text" onClick={() => setPending(null)}>
              Keep playing
            </Button>
            <Button
              variant="text"
              onClick={() => {
                if (pending) apply(pending)
                setPending(null)
              }}
            >
              Change and start over
            </Button>
          </>
        }
      >
        <p className="max-w-[44ch] text-on-surface-variant">
          Changing the setup ends this run, and your decisions in it are lost.
        </p>
      </Dialog>

      {started && (
        <div ref={runRef} className="mt-10 scroll-mt-20">
          <div className="flex items-start gap-3 rounded-2xl bg-error-container p-5 text-on-error-container">
            <Icon name="notifications_active" />
            <p className="min-w-0 wrap-anywhere">
              <span className="font-medium">Alert: </span>
              {incident.alert}
            </p>
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-[18rem_minmax(0,1fr)]">
            <aside aria-label="Run status" className="flex flex-col gap-3 lg:sticky lg:top-20 lg:self-start">
              <div className={cn('flex items-center gap-4 rounded-2xl p-5 transition-colors duration-500', tone.card)}>
                <span className={cn('grid size-12 shrink-0 place-items-center', tone.mark)}>
                  <Icon name={tone.icon} />
                </span>
                <div className="min-w-0">
                  <p className="type-label-lg">Right now</p>
                  <p className="type-title-lg">{vital.label}</p>
                </div>
              </div>
              <dl className="grid grid-cols-4 gap-1 rounded-2xl bg-surface-container-low p-2 lg:grid-cols-2">
                {meters.map(({ label, value, icon }) => (
                  <div key={label} className="flex flex-col-reverse justify-end px-1 py-2.5 max-lg:text-center lg:px-3">
                    <dt className="type-label-md flex items-center gap-1 text-on-surface-variant max-lg:justify-center">
                      <Icon name={icon} className="size-4 max-sm:hidden" />
                      {label}
                    </dt>
                    <dd className="font-semibold tabular-nums sm:text-xl">{value}</dd>
                  </div>
                ))}
              </dl>
              <ul aria-label="Agents" className="list max-lg:hidden">
                {(config.team ? TEAM : (['solo'] as const)).map((id) => (
                  <li
                    key={id}
                    className={cn('flex items-center gap-3 p-3.5 transition-colors', working === id && 'bg-secondary-container')}
                  >
                    <AgentBadge id={id} working={working === id} />
                    <div className="min-w-0">
                      <p className="leading-snug font-medium">{AGENTS[id].name}</p>
                      <p className="text-sm text-on-surface-variant">
                        {working === id ? 'Working…' : AGENTS[id].job}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </aside>

            <div className="min-w-0 space-y-3">
              <div className="relative overflow-hidden rounded-2xl bg-surface-container-low">
                <div className="px-5 pt-4 pb-3 sm:px-6">
                  <h3 className="type-title-lg mb-2">What the agents are doing</h3>
                  <LinearProgress
                    label="Progress to your next decision"
                    value={events.length / run.events.length}
                    flat={caughtUp || paused}
                  />
                </div>
                <Timeline
                  events={events}
                  working={working}
                  hiddenReview={
                    waiting?.kind === 'decision' && !answers.hints?.includes(waiting.id) ? waiting.id : undefined
                  }
                />
                {!caughtUp && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
                    <div role="toolbar" aria-label="Playback" className="toolbar">
                      <IconButton
                        icon="fast_forward"
                        label="Play faster"
                        tip="top"
                        aria-pressed={fast}
                        onClick={() => setFast(!fast)}
                      />
                      <IconButton
                        icon={paused ? 'play_arrow' : 'pause'}
                        label={paused ? 'Resume' : 'Pause'}
                        tip="top"
                        variant="filled"
                        onClick={() => setPaused(!paused)}
                        className="w-16 text-on-primary"
                      />
                      <IconButton
                        icon="skip_next"
                        label="Skip to your next decision"
                        tip="top"
                        onClick={() => setShown(run.events.length)}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div ref={actionRef} className="scroll-mt-20 scroll-mb-4 max-sm:scroll-mb-24">
                {waiting?.kind === 'diagnosis' && (
                  <DiagnosisQuestion causes={incident.causes} onAnswer={(cause) => setAnswers({ ...answers, cause })} />
                )}
                {waiting?.kind === 'decision' && (
                  <Approval
                    key={waiting.id}
                    decision={waiting}
                    reviewed={config.team}
                    hint={answers.hints?.includes(waiting.id) ?? false}
                    onHint={() => setAnswers({ ...answers, hints: [...(answers.hints ?? []), waiting.id] })}
                    onAnswer={(approved) =>
                      setAnswers({ ...answers, choices: { ...answers.choices, [waiting.id]: approved } })
                    }
                  />
                )}
              </div>
            </div>
          </div>

          {result && (
            <Scorecard
              incident={incident}
              config={config}
              answers={answers}
              events={events}
              result={result}
              onRestart={start}
            />
          )}
        </div>
      )}
    </section>
  )
}
