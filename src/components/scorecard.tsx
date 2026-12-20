'use client'

import { useState } from 'react'
import { IncidentCarousel } from '@/components/incident-grid'
import { Button } from '@/components/m3/button'
import { Icon } from '@/components/m3/icon'
import { SplitButton } from '@/components/m3/menu'
import { DatePicker, TimePicker } from '@/components/m3/pickers'
import { CircularProgress } from '@/components/m3/progress'
import { copyText, downloadText } from '@/components/m3/snackbar'
import { formatCost, formatSeconds, formatTokens } from '@/lib/format'
import { postmortem } from '@/lib/postmortem'
import { compare } from '@/lib/simulate'
import type { Answers, Config, Incident, LabEvent, Result } from '@/lib/types'
import { cn } from '@/lib/utils'

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

export function Scorecard({
  incident,
  config,
  answers: given,
  events,
  result,
  onRestart
}: {
  incident: Incident
  config: Config
  answers: Answers
  events: LabEvent[]
  result: Result
  onRestart: () => void
}) {
  const rows = compare(incident, given)
  const [startedAt, setStartedAt] = useState(() => new Date())
  const [picker, setPicker] = useState<'date' | 'time' | null>(null)
  const report = postmortem(incident, config, events, result, startedAt)
  const pick = (value: Date) => {
    setStartedAt(value)
    setPicker(null)
  }
  const answers = events.flatMap((event) => (event.kind === 'answer' ? [event] : []))

  return (
    <div className="mt-12 space-y-3">
      <h2 className="type-headline-lg">How it went</h2>
      <div className="mt-5 grid gap-8 rounded-4xl bg-primary-container p-6 text-on-primary-container sm:p-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-12">
        <div className="justify-self-center text-primary">
          <CircularProgress value={result.score / 100}>
            <p className="text-center">
              <span className="type-display block tabular-nums">{result.score}</span>
              <span className="type-label-lg">out of 100</span>
            </p>
          </CircularProgress>
        </div>
        <div className="min-w-0">
          <h3 className="type-headline-lg">{result.title}</h3>
          <p className="mt-2 max-w-[65ch] text-lg">{result.detail}</p>
          <p className="mt-4 max-w-[65ch]">
            <span className="font-semibold">Cause: </span>
            {incident.rootCause}
          </p>
          {result.deductions.length > 0 && (
            <ul className="list mt-5 text-on-surface">
              {result.deductions.map(({ reason, points }) => (
                <li key={reason} className="flex items-baseline justify-between gap-4 px-4 py-3">
                  <span className="min-w-0 wrap-anywhere">{reason}</span>
                  <span className="font-semibold tabular-nums">−{points}</span>
                </li>
              ))}
            </ul>
          )}
          <Button size="lg" icon="restart_alt" onClick={onRestart} className="mt-6">
            Play it again
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-surface-container-low p-5 sm:p-7">
        <div className="min-w-0">
          <h3 className="type-title-lg">Postmortem</h3>
          <p className="mt-1 max-w-[60ch] text-on-surface-variant">
            The timeline, cause, decisions and lessons of this run in Markdown. It also works as a template for a real one, so you can set when it started.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outlined" icon="calendar_month" aria-haspopup="dialog" onClick={() => setPicker('date')}>
            {startedAt.toLocaleDateString('en', { dateStyle: 'medium' })}
          </Button>
          <Button variant="outlined" icon="schedule" aria-haspopup="dialog" onClick={() => setPicker('time')}>
            {startedAt.toLocaleTimeString('en', { timeStyle: 'short' })}
          </Button>
          <SplitButton
            label="Copy Markdown"
            icon="content_copy"
            onClick={() => copyText(report)}
            items={[
              {
                label: 'Download the file',
                icon: 'download',
                onSelect: () => downloadText(report, `postmortem-${incident.id}.md`)
              }
            ]}
          />
        </div>
        {/* Mounted only while open, so each one starts from the current value. */}
        {picker === 'date' && <DatePicker open value={startedAt} onClose={() => setPicker(null)} onPick={pick} />}
        {picker === 'time' && <TimePicker open value={startedAt} onClose={() => setPicker(null)} onPick={pick} />}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {answers.map(({ decision, answer }) => {
          const right = (answer !== 'rejected') === decision.safe
          const verdict =
            answer === 'automatic'
              ? right
                ? 'Ran without approval, and it was the right fix'
                : 'Ran without approval, and it made things worse'
              : `You ${answer} it. ${right ? 'Good call.' : decision.safe ? 'It was the right fix.' : 'It made things worse.'}`
          return (
            <div key={decision.id} className="rounded-2xl border p-6">
              <p className="type-title-md flex items-center gap-4">
                <span
                  className={cn(
                    'grid size-11 shrink-0 place-items-center',
                    right ? 'shape-cookie-9 bg-success text-on-success' : 'shape-cookie-12 bg-error text-on-error'
                  )}
                >
                  <Icon name={right ? 'check' : 'close'} />
                </span>
                {verdict}
              </p>
              <p className="mt-3 rounded-lg bg-surface-container-highest px-4 py-3 font-mono text-[0.8125rem] wrap-anywhere">
                {decision.command}
              </p>
              <p className="mt-3 text-on-surface-variant">{decision.lesson}</p>
            </div>
          )
        })}
      </div>

      <div className="rounded-2xl bg-surface-container-low p-5 sm:p-7">
        <h3 className="type-title-lg">The same incident in other setups</h3>
        <p className="mt-1 max-w-[70ch] text-on-surface-variant">
          Setups with safety rules on use your own decisions. With the rules off, every action runs.
        </p>
        <div tabIndex={0} role="region" aria-label="Comparison of setups" className="scroll-thin mt-4 overflow-x-auto max-md:hidden">
          <table className="w-full text-left tabular-nums">
            <thead className="text-sm text-on-surface-variant">
              <tr>
                {['Setup', 'Score', 'Risky actions run', 'Time', 'Tokens', 'Example cost'].map((heading) => (
                  <th key={heading} scope="col" className="px-4 py-2 font-medium">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ label, config: setup, result: other }) => {
                const current = setup.team === config.team && setup.safety === config.safety
                return (
                  <tr
                    key={label}
                    className={cn(
                      '[&>*]:px-4 [&>*]:py-3.5 [&>*:first-child]:rounded-l-xl [&>*:last-child]:rounded-r-xl',
                      current && 'bg-secondary-container text-on-secondary-container'
                    )}
                  >
                    <th scope="row" className="font-medium">
                      {label}
                      {current && ' (yours)'}
                    </th>
                    <td className="font-semibold">{other.score}</td>
                    <td>{other.ran.length}</td>
                    <td>{formatSeconds(other.totals.seconds)}</td>
                    <td>{formatTokens(other.totals.tokensIn + other.totals.tokensOut)}</td>
                    <td>{formatCost(other.totals.cost)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 space-y-2 md:hidden">
          {rows.map(({ label, config: setup, result: other }) => {
            const current = setup.team === config.team && setup.safety === config.safety
            return (
              <li key={label} className={cn('rounded-lg p-4', current ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-highest')}>
                <p className="flex justify-between gap-3 font-medium">
                  <span>
                    {label}
                    {current && ' (yours)'}
                  </span>
                  <span className="font-semibold">{other.score}</span>
                </p>
                <p className="mt-1 text-sm">
                  {plural(other.ran.length, 'risky action')} run, {formatSeconds(other.totals.seconds)},{' '}
                  {formatTokens(other.totals.tokensIn + other.totals.tokensOut)} tokens, {formatCost(other.totals.cost)}
                </p>
              </li>
            )
          })}
        </ul>
      </div>

      <section aria-label="More incidents" className="pt-10">
        <IncidentCarousel except={incident.id} title={<h3 className="type-headline-lg">Try another incident</h3>} />
      </section>
    </div>
  )
}
