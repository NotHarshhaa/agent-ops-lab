'use client'

import { useId, useState, type ReactNode } from 'react'
import { Icon, type IconName } from '@/components/m3/icon'
import { Slider } from '@/components/m3/slider'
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

  const tips: { icon: IconName; text: ReactNode }[] = [
    {
      icon: 'savings',
      text:
        saved > 0.005
          ? `Prompt caching would cut the cost of a task by about ${Math.round(saved * 100)}%.`
          : 'Prompt caching wouldn’t help here. It pays off when several calls share the same start.'
    },
    {
      icon: input.agents === 1 ? 'group' : 'person',
      text: `${input.agents === 1 ? 'Splitting the work between three agents' : 'Giving all the work to one agent'} would make a task cost ${money(other.perRun)} instead of ${money(result.perRun)}, without caching.`
    },
    {
      icon: 'filter_list',
      text: (
        <>
          Reading half as much would make a task cost {money(estimate({ ...input, reads: input.reads / 2 }).perRun)}. Try{' '}
          <code className="font-mono text-sm">--tail</code>, <code className="font-mono text-sm">grep</code> or a
          narrower query.
        </>
      )
    }
  ]

  return (
    <div className="mt-8 grid gap-3 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start">
      <div className="space-y-5 rounded-2xl bg-surface-container-low p-5 sm:p-7">
        {FIELDS.map(({ key, label, hint, min, max, step }) => (
          <div key={key}>
            <div className="flex items-center justify-between gap-4">
              <label htmlFor={`${id}-${key}`} className="min-w-0">
                <span className="block font-medium">{label}</span>
                <span className="block text-sm text-on-surface-variant">{hint}</span>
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
                className="field-outlined w-26 shrink-0 text-right tabular-nums"
              />
            </div>
            <Slider
              label={label}
              min={min}
              max={max}
              step={step}
              value={input[key]}
              onChange={(value) => setInput({ ...input, [key]: value })}
            />
          </div>
        ))}
        <div className="grid grid-cols-2 gap-3">
          {PRICES.map(({ key, label }) => (
            <div key={key} className="field">
              <label htmlFor={`${id}-${key}`}>{label}</label>
              <input
                id={`${id}-${key}`}
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                defaultValue={input[key]}
                onChange={(event) => setInput({ ...input, [key]: clamp(event.target.valueAsNumber, 0, 1000) })}
                className="tabular-nums"
              />
            </div>
          ))}
        </div>
        <p className="text-sm text-on-surface-variant">
          In dollars per million tokens. These are example prices. Use the ones from your provider’s price list.
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <div className="relative overflow-hidden rounded-2xl bg-primary-container p-5 text-on-primary-container sm:p-7">
          <span
            aria-hidden
            className="shape-cookie-12 absolute -top-6 -right-6 grid size-36 place-items-center bg-primary text-on-primary max-sm:hidden"
          >
            <Icon name="payments_fill" className="size-12" />
          </span>
          <p className="type-title-md">Per month</p>
          <p className="type-display mt-1 tabular-nums">{money(result.perMonth)}</p>
          <dl className="relative mt-8 grid grid-cols-2 gap-1 text-on-surface">
            {totals.map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end rounded-lg bg-surface-container-lowest p-4">
                <dt className="text-sm text-on-surface-variant">{label}</dt>
                <dd className="type-title-lg tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <figure className="rounded-2xl bg-surface-container-low p-5 sm:p-7">
          <figcaption>
            <h2 className="type-title-lg">Tokens sent with each call</h2>
            <p className="mt-1 text-on-surface-variant tabular-nums">
              Call {shown + 1} of {sent.length} sends {(sent[shown] ?? 0).toLocaleString('en')} tokens
            </p>
          </figcaption>
          <div
            aria-hidden
            onPointerLeave={() => setHovered(null)}
            className="mt-5 flex h-48 items-stretch gap-0.5 border-b"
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
                    'w-full max-w-6 rounded-t-sm bg-primary transition-opacity',
                    hovered !== null && i !== shown && 'opacity-45'
                  )}
                />
              </div>
            ))}
          </div>
          <details className="group mt-3 text-sm">
            <summary className="btn btn-text state -ml-3">
              Show as a table
              <Icon name="keyboard_arrow_down" className="transition-transform group-open:rotate-180" />
            </summary>
            <div
              tabIndex={0}
              role="region"
              aria-label="Tokens per call"
              className="scroll-thin max-h-60 overflow-y-auto"
            >
              <table className="w-full tabular-nums">
                <thead>
                  <tr className="text-left text-on-surface-variant">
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
                    <tr key={i} className="border-t">
                      <td className="py-1.5">{i + 1}</td>
                      <td className="py-1.5 pr-3 text-right">{tokens.toLocaleString('en')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </figure>

        <div className="rounded-2xl border p-5 sm:p-7">
          <h2 className="type-title-lg">What would change it</h2>
          <ul className="mt-2 divide-y">
            {tips.map(({ icon, text }) => (
              <li key={icon} className="flex items-center gap-4 py-3.5">
                <Icon name={icon} className="text-primary" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-on-surface-variant">
            The caching figures charge a tenth of the input price for text the model has already seen, and a quarter more
            than the input price for new text. Check your provider’s rates.
          </p>
        </div>
      </div>
    </div>
  )
}
