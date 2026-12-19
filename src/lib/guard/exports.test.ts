import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { RULES } from './engine.mjs'
import { SETTINGS, agentsMd, hookScript, toChanges } from './exports'

const engine = readFileSync(path.join(process.cwd(), 'src/lib/guard/engine.mjs'), 'utf8')
const folder = mkdtempSync(path.join(tmpdir(), 'ops-guard-'))
afterAll(() => rmSync(folder, { recursive: true }))

/** Runs the generated hook the way Claude Code does: JSON in on stdin, JSON out on stdout. */
const run = (input: string, changes = {}) => {
  const file = path.join(folder, 'hook.mjs')
  writeFileSync(file, hookScript(engine, changes))
  const { status, stdout } = spawnSync(process.execPath, [file], { input, encoding: 'utf8' })
  return { status, output: stdout ? JSON.parse(stdout).hookSpecificOutput : null }
}
const bash = (command: string) => JSON.stringify({ tool_name: 'Bash', tool_input: { command } })

describe('the generated hook', () => {
  it('denies, asks, or stays out of the way', () => {
    expect(run(bash('kubectl delete ns shop')).output).toMatchObject({
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: expect.stringContaining('kubectl delete ns shop')
    })
    expect(run(bash('git push')).output.permissionDecision).toBe('ask')
    expect(run(bash('kubectl get pods'))).toEqual({ status: 0, output: null })
    expect(run(bash('npm test'))).toEqual({ status: 0, output: null })
  })

  it('uses your own verdicts', () => {
    expect(run(bash('git push'), { 'git-push': 'block' }).output.permissionDecision).toBe('deny')
  })

  it('fails on input it can’t read, so onFailure blocks the command', () => {
    expect(run('not json').status).toBe(1)
    expect(SETTINGS).toContain('"onFailure": "block"')
  })
})

describe('toChanges', () => {
  it('keeps only what differs from the defaults', () => {
    expect(toChanges({ off: [], verdicts: { 'git-push': 'ask', 'tf-apply': 'block' } })).toEqual({ 'tf-apply': 'block' })
  })
  it('switches off every rule of a tool', () => {
    const changes = toChanges({ off: ['sql'], verdicts: {} })
    expect(Object.keys(changes)).toEqual(RULES.filter(({ tool }) => tool === 'sql').map(({ id }) => id))
  })
})

it('writes the rules for AGENTS.md', () => {
  const text = agentsMd({ 'tf-destroy': 'off' })
  expect(text).toContain('Kubernetes: Bulk deletes')
  expect(text).not.toContain('Destroying infrastructure')
})
