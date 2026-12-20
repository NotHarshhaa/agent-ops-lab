'use client'

import { useMemo, useState } from 'react'
import { CodeBlock, CopyButton, FileButton } from '@/components/code'
import { Button } from '@/components/m3/button'
import { ButtonGroup } from '@/components/m3/button-group'
import { Chip } from '@/components/m3/chip'
import { Icon } from '@/components/m3/icon'
import { Menu } from '@/components/m3/menu'
import { SearchBar } from '@/components/m3/search'
import { copyText, downloadText, snackbar } from '@/components/m3/snackbar'
import { Tabs } from '@/components/m3/tabs'
import { RULES, type Tool, type Verdict } from '@/lib/guard/engine.mjs'
import { HOOK_PATH, READ_ONLY, SETTINGS, TEST_COMMAND, TOOLS, agentsMd, hookScript, toChanges } from '@/lib/guard/exports'
import { usePolicy } from '@/lib/store'

const OPTIONS: { value: Verdict; label: string }[] = [
  { value: 'block', label: 'Block' },
  { value: 'ask', label: 'Ask' },
  { value: 'allow', label: 'Allow' }
]

export function Guardrails({ engine }: { engine: string }) {
  const [policy, setPolicy] = usePolicy()
  const [tab, setTab] = useState<'hook' | 'agents' | 'access'>('hook')
  const [query, setQuery] = useState('')
  const changes = useMemo(() => toChanges(policy), [policy])
  const script = useMemo(() => hookScript(engine, changes), [engine, changes])
  const words = query.trim().toLowerCase()
  const groups = TOOLS.filter(({ id }) => !policy.off.includes(id))
    .map(({ id, label }) => ({
      id,
      label,
      rules: RULES.filter(
        ({ tool, title, why }) => tool === id && `${label} ${title} ${why}`.toLowerCase().includes(words)
      )
    }))
    .filter(({ rules }) => rules.length > 0)

  const reset = () => {
    setPolicy({ off: [], verdicts: {} })
    snackbar('Rules reset', { label: 'Undo', onClick: () => setPolicy(policy) })
  }

  const toggle = (tool: Tool) =>
    setPolicy({
      ...policy,
      off: policy.off.includes(tool) ? policy.off.filter((id) => id !== tool) : [...policy.off, tool]
    })

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-6">
      <section aria-labelledby="rules-title" className="min-w-0">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <h2 id="rules-title" className="type-headline-sm">
            1. Choose the rules
          </h2>
          {Object.keys(changes).length > 0 && (
            <Button variant="tonal" icon="restart_alt" onClick={reset}>
              Reset
            </Button>
          )}
        </div>
        <p className="mt-1 text-on-surface-variant">
          Switch off what your agent doesn’t use. Your changes stay in this browser.
        </p>
        <div role="group" aria-label="Tools" className="mt-4 flex flex-wrap gap-2">
          {TOOLS.map(({ id, label }) => (
            <Chip key={id} selected={!policy.off.includes(id)} onClick={() => toggle(id)}>
              {label}
            </Chip>
          ))}
        </div>

        <SearchBar label="Search rules" value={query} onChange={setQuery} className="mt-4" />
        {groups.length === 0 && (
          <p className="mt-4 rounded-2xl bg-surface-container-low p-8 text-center text-on-surface-variant">
            {words ? 'No rule matches that.' : 'Every tool is switched off.'}
          </p>
        )}
        {/* A search opens the groups it finds something in. */}
        <div className="list mt-4">
          {groups.map(({ id, label, rules }) => {
            const count = (wanted: Verdict) =>
              rules.filter((rule) => (policy.verdicts[rule.id] ?? rule.verdict) === wanted).length
            return (
              <details key={`${id}-${Boolean(words)}`} open={words ? true : undefined} className="group">
                <summary className="state flex min-h-16 cursor-pointer items-center justify-between gap-3 px-5 py-3">
                  <span>
                    <span className="type-title-md block">{label}</span>
                    <span className="block text-sm text-on-surface-variant">
                      {count('block')} blocked, {count('ask')} ask first, {count('allow')} allowed
                    </span>
                  </span>
                  <Icon
                    name="keyboard_arrow_down"
                    className="transition-transform duration-350 group-open:rotate-180"
                  />
                </summary>
                <ul className="divide-y px-5 pb-2">
                  {rules.map((rule) => (
                    <li key={rule.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 py-3.5">
                      <div className="min-w-56 flex-1">
                        <p className="font-medium">{rule.title}</p>
                        <p className="text-sm text-on-surface-variant">{rule.why}</p>
                      </div>
                      <ButtonGroup
                        label={rule.title}
                        options={OPTIONS}
                        value={policy.verdicts[rule.id] ?? rule.verdict}
                        onChange={(verdict) =>
                          setPolicy({ ...policy, verdicts: { ...policy.verdicts, [rule.id]: verdict } })
                        }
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
        <h2 id="install-title" className="flex min-h-11 items-center type-headline-sm">
          2. Give them to your agent
        </h2>
        <p className="mt-1 text-on-surface-variant">Use more than one. Each catches what another misses.</p>
        <Tabs
          label="What to install"
          tabs={[
            { value: 'hook', label: 'Claude Code hook', icon: 'terminal' },
            { value: 'agents', label: 'AGENTS.md', icon: 'description' },
            { value: 'access', label: 'Read-only access', icon: 'lock' }
          ]}
          value={tab}
          onChange={setTab}
          className="mt-4 rounded-2xl bg-surface-container-low"
        >
          <div className="p-5 sm:p-6">
            {tab === 'hook' && <Hook script={script} />}
            {tab === 'agents' && <AgentsFile text={agentsMd(changes)} />}
            {tab === 'access' && <Access />}
          </div>
        </Tabs>
      </section>

      <div className="fab-place">
        <Menu
          fab
          label="Get the files"
          items={[
            { label: 'Hook script', icon: 'terminal', onSelect: () => downloadText(script, 'ops-guard.mjs') },
            { label: 'AGENTS.md', icon: 'description', onSelect: () => downloadText(agentsMd(changes), 'AGENTS.md') },
            { label: 'Copy settings.json', icon: 'content_copy', onSelect: () => copyText(SETTINGS) }
          ]}
          trigger={(props, open) => (
            <button type="button" aria-label="Get the files" className="fab state" {...props}>
              <Icon name={open ? 'close' : 'download'} />
            </button>
          )}
        />
      </div>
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
          <p className="mt-1 font-mono text-sm wrap-anywhere text-on-surface-variant">{HOOK_PATH}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <FileButton text={script} file="ops-guard.mjs" />
          </div>
          <details className="group mt-2">
            <summary className="btn btn-text state -ml-3">
              Read the script first
              <Icon name="keyboard_arrow_down" className="transition-transform group-open:rotate-180" />
            </summary>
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
          <p className="mt-2 text-sm text-on-surface-variant">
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
          <p className="mt-2 text-sm text-on-surface-variant">
            The answer should contain <code className="font-mono">&quot;permissionDecision&quot;:&quot;deny&quot;</code>. On
            Windows, run it in Git Bash.
          </p>
        </li>
      </ol>
      <div className="type-body-md mt-6 flex gap-3 rounded-lg bg-warning-container p-4 text-on-warning-container">
        <Icon name="warning" />
        <p>
          The hook reads Bash commands only. It can’t see inside scripts or programs, so also give the agent an account
          that can only read.
        </p>
      </div>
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
        <FileButton text={text} file="AGENTS.md" />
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
      <Tabs
        label="System"
        secondary
        tabs={READ_ONLY.map((item) => ({ value: item.id, label: item.label }))}
        value={id}
        onChange={setId}
        className="mt-4"
      >
        <p className="type-body-md mt-4 text-on-surface-variant">{note}</p>
        <div className="my-4">
          <FileButton text={code} file={file} />
        </div>
        <CodeBlock code={code} label={file} />
      </Tabs>
    </>
  )
}
