'use client'

import { useId, useState } from 'react'
import { estimate, type CostInput } from '@/lib/cost'
import { formatTokens } from '@/lib/format'
import { cn } from '@/lib/utils'

const START: CostInput = {
  calls: 25,
  start: 12000,
  reads: 1500,
  writes: 250,
  agents: 1,
  runsPerDay: 40,
  inputPrice: 3,
  outputPrice: 15
}

const FIELDS: { key: keyof CostInput; label: string; hint: string; min: number; max: number; step: number }[] = [
  { key: 'calls', label: 'Model calls per task', hint: 'One for each step the agent takes', min: 1, max: 80, step: 1 },
  { key: 'start', label: 'Starting tokens', hint: 'Instructions and tool definitions', min: 500, max: 60000, step: 500 },
  { key: 'reads', label: 'Tokens read per call', hint: 'Files, logs and command output', min: 0, max: 20000, step: 100 },
  { key: 'writes', label: 'Tokens written per call', hint: 'Reasoning, text and commands', min: 10, max: 4000, step: 10 },
  { key: 'agents', label: 'Agents sharing the work', hint: 'Each one starts with a short context', min: 1, max: 8, step: 1 },
  { key: 'runsPerDay', label: 'Tasks per day', hint: 'A month counts as 30 days', min: 1, max: 2000, step: 1 }
]

const PRICES: { key: 'inputPrice' | 'outputPrice'; label: string }[] = [
  { key: 'inputPrice', label: 'Input price' },
  { key: 'outputPrice', label: 'Output price' }
]

const money = (dollars: number) =>
  dollars.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: dollars < 1000 ? 2 : 0,
    maximumFractionDigits: dollars < 0.1 ? 3 : dollars < 1000 ? 2 : 0
  })

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value || 0))

export function CostCalculator() {
  const id = useId()
  const [input, setInput] = useState(START)
  const [hovered, setHovered] = useState<number | null>(null)
  const result = estimate(input)
  const { sent } = result
  const largest = Math.max(...sent)
  const shown = hovered !== null && hovered < sent.length ? hovered : sent.length - 1
  const saved = result.perRun ? 1 - result.perRunCached / result.perRun : 0
  const other = estimate({ ...input, agents: input.agents === 1 ? 3 : 1 })
  const totals = [
    ['One task', money(result.perRun)],
    ['One task with caching', money(result.perRunCached)],
    ['Month with caching', money(result.perMonthCached)],
    ['Input tokens per task', formatTokens(result.tokensIn)]
  ] as const

  return (
    <div className="mt-8 grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
      <div className="space-y-6 rounded-2xl bg-card p-5 sm:p-7">
        {FIELDS.map(({ key, label, hint, min, max, step }) => (
          <div key={key}>
            <div className="flex items-center justify-between gap-4">
              <label htmlFor={`${id}-${key}`} className="min-w-0">
                <span className="block font-medium">{label}</span>
                <span className="block text-sm text-muted-foreground">{hint}</span>
              </label>
              <input
                id={`${id}-${key}`}
                type="number"
                inputMode="numeric"
                min={min}
                max={max}
                // An empty string lets people clear the field while they type.
                value={input[key] || ''}
                onChange={(event) =>
                  setInput({ ...input, [key]: clamp(Math.round(event.target.valueAsNumber), 0, max) })
                }
                onBlur={() => setInput({ ...input, [key]: clamp(input[key], min, max) })}
                placeholder="0"
                className="field min-h-11 w-28 shrink-0 px-3 text-right tabular-nums"
              />
            </div>
            <input
              type="range"
              aria-label={label}
              min={min}
              max={max}
              step={step}
              value={input[key]}
              onChange={(event) => setInput({ ...input, [key]: event.target.valueAsNumber })}
              className="mt-2 block h-6 w-full cursor-pointer accent-primary"
            />
          </div>
        ))}
        <div className="grid grid-cols-2 gap-3">
          {PRICES.map(({ key, label }) => (
            <label key={key} className="block min-w-0">
              <span className="block font-medium">{label}</span>
              <span className="block text-sm text-muted-foreground">$ per million tokens</span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                defaultValue={input[key]}
                onChange={(event) => setInput({ ...input, [key]: clamp(event.target.valueAsNumber, 0, 1000) })}
                className="field mt-2 min-h-11 px-3 tabular-nums"
              />
            </label>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          These are example prices. Use the ones from your provider’s price list.
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="panel rounded-2xl p-5 sm:p-7">
          <p className="text-muted-foreground">Per month</p>
          <p className="mt-1 font-heading text-5xl leading-none font-semibold sm:text-6xl">{money(result.perMonth)}</p>
          <dl className="group-list mt-6 grid-cols-2">
            {totals.map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end p-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <figure className="rounded-2xl bg-card p-5 sm:p-7">
          <figcaption>
            <h2 className="text-xl font-semibold">Tokens sent with each call</h2>
            <p className="mt-1 text-muted-foreground tabular-nums">
              Call {shown + 1} of {sent.length} sends {(sent[shown] ?? 0).toLocaleString('en')} tokens
            </p>
          </figcaption>
          <div
            aria-hidden
            onPointerLeave={() => setHovered(null)}
            className="mt-5 flex h-48 items-stretch gap-0.5 border-b border-border"
          >
            {sent.map((tokens, i) => (
              <div
                key={i}
                onPointerEnter={() => setHovered(i)}
                onPointerDown={() => setHovered(i)}
                className="flex min-w-0 flex-1 items-end justify-center"
              >
                <div
                  style={{ height: `${(tokens / largest) * 100}%` }}
                  className={cn(
                    'w-full max-w-6 rounded-t bg-primary transition-opacity',
                    hovered !== null && i !== shown && 'opacity-45'
                  )}
                />
              </div>
            ))}
          </div>
          <details className="mt-3 text-sm">
            <summary className="min-h-11 cursor-pointer py-2.5 font-medium">Show as a table</summary>
            <div
              tabIndex={0}
              role="region"
              aria-label="Tokens per call"
              className="styled-scrollbar max-h-60 overflow-y-auto"
            >
              <table className="w-full tabular-nums">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th scope="col" className="py-1.5 font-medium">
                      Call
                    </th>
                    <th scope="col" className="py-1.5 pr-3 text-right font-medium">
                      Tokens sent
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sent.map((tokens, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="py-1.5">{i + 1}</td>
                      <td className="py-1.5 pr-3 text-right">{tokens.toLocaleString('en')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </figure>

        <div className="rounded-2xl bg-card p-5 sm:p-7">
          <h2 className="text-xl font-semibold">What would change it</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-primary">
            <li>
              {saved > 0.005
                ? `Prompt caching would cut the cost of a task by about ${Math.round(saved * 100)}%.`
                : 'Prompt caching wouldn’t help here. It pays off when several calls share the same start.'}
            </li>
            <li>
              {input.agents === 1 ? 'Splitting the work between three agents' : 'Giving all the work to one agent'} would
              make a task cost {money(other.perRun)} instead of {money(result.perRun)}, without caching.
            </li>
            <li>
              Reading half as much would make a task cost {money(estimate({ ...input, reads: input.reads / 2 }).perRun)}.
              Try <code className="font-mono text-sm">--tail</code>, <code className="font-mono text-sm">grep</code> or a
              narrower query.
            </li>
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">
            The caching figures charge a tenth of the input price for text the model has already seen, and a quarter more
            than the input price for new text. Check your provider’s rates.
          </p>
        </div>
      </div>
    </div>
  )
}
