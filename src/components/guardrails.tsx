'use client'

import { useMemo, useState } from 'react'
import { Check, ChevronDown, RotateCcw } from 'lucide-react'
import { ButtonGroup } from '@/components/button-group'
import { CodeBlock, CopyButton, DownloadButton } from '@/components/copy'
import { RULES, type Tool, type Verdict } from '@/lib/guard/engine.mjs'
import { HOOK_PATH, READ_ONLY, SETTINGS, TEST_COMMAND, TOOLS, agentsMd, hookScript, toChanges } from '@/lib/guard/exports'
import { usePolicy } from '@/lib/store'
import { cn } from '@/lib/utils'

const OPTIONS: { value: Verdict; label: string }[] = [
  { value: 'block', label: 'Block' },
  { value: 'ask', label: 'Ask' },
  { value: 'allow', label: 'Allow' }
]

export function Guardrails({ engine }: { engine: string }) {
  const [policy, setPolicy] = usePolicy()
  const [tab, setTab] = useState<'hook' | 'agents' | 'access'>('hook')
  const changes = useMemo(() => toChanges(policy), [policy])

  const toggle = (tool: Tool) =>
    setPolicy({
      ...policy,
      off: policy.off.includes(tool) ? policy.off.filter((id) => id !== tool) : [...policy.off, tool]
    })

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-6">
      <section aria-labelledby="rules-title" className="min-w-0">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <h2 id="rules-title" className="text-2xl font-semibold">
            1. Choose the rules
          </h2>
          {Object.keys(changes).length > 0 && (
            <button
              type="button"
              onClick={() => setPolicy({ off: [], verdicts: {} })}
              className="button button-tonal min-h-11 px-4 text-sm"
            >
              <RotateCcw aria-hidden />
              Reset
            </button>
          )}
        </div>
        <p className="mt-1 text-muted-foreground">
          Switch off what your agent doesn’t use. Your changes stay in this browser.
        </p>
        <div role="group" aria-label="Tools" className="mt-4 flex flex-wrap gap-2">
          {TOOLS.map(({ id, label }) => {
            const on = !policy.off.includes(id)
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(id)}
                className={cn(
                  'inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors',
                  on
                    ? 'border-transparent bg-tonal text-tonal-foreground'
                    : 'border-input text-muted-foreground hover:bg-muted'
                )}
              >
                {on && <Check aria-hidden className="size-4" />}
                {label}
              </button>
            )
          })}
        </div>

        <div className="group-list mt-4">
          {TOOLS.filter(({ id }) => !policy.off.includes(id)).map(({ id, label }) => {
            const rules = RULES.filter(({ tool }) => tool === id)
            const count = (wanted: Verdict) =>
              rules.filter((rule) => (policy.verdicts[rule.id] ?? rule.verdict) === wanted).length
            return (
              <details key={id} className="group">
                <summary className="state-layer flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
                  <span>
                    <span className="block text-lg font-medium">{label}</span>
                    <span className="block text-sm text-muted-foreground">
                      {count('block')} blocked, {count('ask')} ask first, {count('allow')} allowed
                    </span>
                  </span>
                  <ChevronDown aria-hidden className="size-5 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <ul className="divide-y divide-border px-5 pb-2">
                  {rules.map((rule) => (
                    <li key={rule.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 py-3.5">
                      <div className="min-w-56 flex-1">
                        <p className="font-medium">{rule.title}</p>
                        <p className="text-sm text-muted-foreground">{rule.why}</p>
                      </div>
                      <ButtonGroup
                        label={rule.title}
                        options={OPTIONS}
                        value={policy.verdicts[rule.id] ?? rule.verdict}
                        onChange={(verdict) =>
                          setPolicy({ ...policy, verdicts: { ...policy.verdicts, [rule.id]: verdict } })
                        }
                        className="[&>button]:px-3"
                      />
                    </li>
                  ))}
                </ul>
              </details>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="install-title" className="min-w-0">
        <h2 id="install-title" className="flex min-h-11 items-center text-2xl font-semibold">
          2. Give them to your agent
        </h2>
        <p className="mt-1 text-muted-foreground">Use more than one. Each catches what another misses.</p>
        <ButtonGroup
          label="What to install"
          options={[
            { value: 'hook', label: 'Claude Code hook' },
            { value: 'agents', label: 'AGENTS.md' },
            { value: 'access', label: 'Read-only access' }
          ]}
          value={tab}
          onChange={setTab}
          className="mt-4"
        />
        <div className="mt-4 rounded-2xl bg-card p-5 sm:p-6">
          {tab === 'hook' && <Hook script={hookScript(engine, changes)} />}
          {tab === 'agents' && <AgentsFile text={agentsMd(changes)} />}
          {tab === 'access' && <Access />}
        </div>
      </section>
    </div>
  )
}

function Hook({ script }: { script: string }) {
  return (
    <>
      <p>
        Claude Code runs this script before every Bash command. It refuses what you block and shows you what needs a yes.
        Everything else keeps your normal permission settings.
      </p>
      <ol className="mt-5 space-y-6">
        <li>
          <h3 className="font-semibold">Save the script in your project</h3>
          <p className="mt-1 font-mono text-sm wrap-anywhere text-muted-foreground">{HOOK_PATH}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <DownloadButton text={script} file="ops-guard.mjs" primary />
            <CopyButton text={script} label="Copy script" />
          </div>
          <details className="mt-2">
            <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-medium">Read the script first</summary>
            <CodeBlock code={script} label="Hook script" />
          </details>
        </li>
        <li>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">
              Add this to <code className="font-mono text-sm">.claude/settings.json</code>
            </h3>
            <CopyButton text={SETTINGS} />
          </div>
          <div className="mt-3">
            <CodeBlock code={SETTINGS} label="Settings" />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            onFailure blocks the command if the script is missing or crashes. It needs Claude Code 2.1.295 or later.
          </p>
        </li>
        <li>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Test it without running anything</h3>
            <CopyButton text={TEST_COMMAND} />
          </div>
          <div className="mt-3">
            <CodeBlock code={TEST_COMMAND} label="Test command" />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            The answer should contain <code className="font-mono">&quot;permissionDecision&quot;:&quot;deny&quot;</code>. On
            Windows, run it in Git Bash.
          </p>
        </li>
      </ol>
      <p className="mt-6 rounded-xl bg-warning-container px-4 py-3 text-sm text-warning-container-foreground">
        The hook reads Bash commands only. It can’t see inside scripts or programs, so also give the agent an account that
        can only read.
      </p>
    </>
  )
}

function AgentsFile({ text }: { text: string }) {
  return (
    <>
      <p>
        Many coding agents read this file from the top folder of a project. An agent can still ignore it, so don’t rely
        on it alone.
      </p>
      <div className="my-4 flex flex-wrap gap-2">
        <DownloadButton text={text} file="AGENTS.md" primary />
        <CopyButton text={text} />
      </div>
      <CodeBlock code={text} label="AGENTS.md" />
    </>
  )
}

function Access() {
  const [id, setId] = useState<(typeof READ_ONLY)[number]['id']>('kubernetes')
  const { code, file, note } = READ_ONLY.find((item) => item.id === id) ?? READ_ONLY[0]
  return (
    <>
      <p>
        This is the strongest of the three. If the account can only read, a bad command fails even when nothing else
        stops it.
      </p>
      <ButtonGroup
        label="System"
        options={READ_ONLY.map((item) => ({ value: item.id, label: item.label }))}
        value={id}
        onChange={setId}
        className="mt-4"
      />
      <p className="mt-4 text-sm text-muted-foreground">{note}</p>
      <div className="my-4 flex flex-wrap gap-2">
        <DownloadButton text={code} file={file} primary />
        <CopyButton text={code} />
      </div>
      <CodeBlock code={code} label={file} />
    </>
  )
}
