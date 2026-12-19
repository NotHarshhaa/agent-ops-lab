'use client'

import { Check, RotateCcw, X } from 'lucide-react'
import { CopyButton, DownloadButton } from '@/components/copy'
import { IncidentGrid } from '@/components/incident-grid'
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
  const report = postmortem(incident, config, events, result)
  const answers = events.flatMap((event) => (event.kind === 'answer' ? [event] : []))

  return (
    <div className="mt-12 space-y-3">
      <h2 className="text-3xl font-semibold sm:text-4xl">How it went</h2>
      <div className="panel mt-6 grid gap-8 rounded-3xl p-6 sm:p-10 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-12">
        <div className="shape-cookie grid size-44 place-content-center justify-self-center bg-primary text-center text-primary-foreground">
          <p className="text-6xl leading-none font-semibold tabular-nums">{result.score}</p>
          <p className="mt-1 text-sm">out of 100</p>
        </div>
        <div className="min-w-0">
          <h3 className="text-2xl font-semibold sm:text-3xl">{result.title}</h3>
          <p className="mt-2 max-w-[65ch] text-lg text-muted-foreground">{result.detail}</p>
          <p className="mt-4 max-w-[65ch]">
            <span className="font-semibold">Cause: </span>
            {incident.rootCause}
          </p>
          {result.deductions.length > 0 && (
            <ul className="group-list mt-5">
              {result.deductions.map(({ reason, points }) => (
                <li key={reason} className="flex items-baseline justify-between gap-4 px-4 py-3">
                  <span className="min-w-0 wrap-anywhere">{reason}</span>
                  <span className="font-semibold tabular-nums">−{points}</span>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={onRestart} className="button mt-6">
            <RotateCcw aria-hidden />
            Play it again
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-card p-5 sm:p-7">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold">Postmortem</h3>
          <p className="mt-1 max-w-[60ch] text-muted-foreground">
            The timeline, cause, decisions and lessons of this run in Markdown. It also works as a template for a real one.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={report} label="Copy Markdown" />
          <DownloadButton text={report} file={`postmortem-${incident.id}.md`} />
        </div>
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
            <div key={decision.id} className="rounded-2xl bg-card p-6">
              <p className="flex items-center gap-3 text-lg font-semibold">
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-full',
                    right ? 'bg-primary text-primary-foreground' : 'bg-error-container text-error-container-foreground'
                  )}
                >
                  {right ? <Check aria-hidden className="size-5" /> : <X aria-hidden className="size-5" />}
                </span>
                {verdict}
              </p>
              <p className="mt-3 rounded-xl bg-muted px-4 py-3 font-mono text-[0.8125rem] wrap-anywhere">
                {decision.command}
              </p>
              <p className="mt-3 text-muted-foreground">{decision.lesson}</p>
            </div>
          )
        })}
      </div>

      <div className="rounded-2xl bg-card p-5 sm:p-7">
        <h3 className="text-xl font-semibold">The same incident in other setups</h3>
        <p className="mt-1 max-w-[70ch] text-muted-foreground">
          Setups with safety rules on use your own decisions. With the rules off, every action runs.
        </p>
        <div tabIndex={0} role="region" aria-label="Comparison of setups" className="styled-scrollbar mt-4 overflow-x-auto max-md:hidden">
          <table className="w-full text-left tabular-nums">
            <thead className="text-sm text-muted-foreground">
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
                      current && 'bg-tonal text-tonal-foreground'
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
              <li key={label} className={cn('rounded-xl p-4', current ? 'bg-tonal text-tonal-foreground' : 'bg-muted')}>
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

      <h3 className="pt-8 text-2xl font-semibold">Try another incident</h3>
      <IncidentGrid except={incident.id} limit={3} />
    </div>
  )
}
