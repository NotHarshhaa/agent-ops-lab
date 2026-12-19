import { describe, expect, it } from 'vitest'
import { INCIDENTS } from './incidents'
import { APPROVAL_SECONDS, POINTS, SETUPS, compare, listDecisions, simulate } from './simulate'
import type { Choices, Decision } from './types'

const team = { team: true, safety: true }
const solo = { team: false, safety: true }

/** Every combination of answers. */
const combinations = (ids: string[]): Choices[] =>
  ids.reduce<Choices[]>((all, id) => all.flatMap((c) => [{ ...c, [id]: true }, { ...c, [id]: false }]), [{}])

it('doesn’t ask for the same answers in every incident', () => {
  const patterns = INCIDENTS.map(({ flow }) => listDecisions(flow).map(({ safe }) => safe).join())
  expect(new Set(patterns).size).toBeGreaterThan(2)
})

describe.each(INCIDENTS)('$id', (incident) => {
  const decisions = listDecisions(incident.flow)
  const cause = incident.causes.findIndex(({ right }) => right)
  const choices = Object.fromEntries(decisions.map(({ id, safe }) => [id, safe]))
  const right = { choices, cause }
  const risky = decisions.filter(({ safe }) => !safe)

  it('has good and bad actions, one question and one right cause', () => {
    expect(new Set(decisions.map(({ safe }) => safe)).size).toBe(2)
    expect(new Set(decisions.map(({ id }) => id)).size).toBe(decisions.length)
    expect(incident.flow.filter(({ kind }) => kind === 'diagnosis')).toHaveLength(1)
    expect(incident.causes.filter((option) => option.right)).toHaveLength(1)
  })

  it('reaches an ending whatever the visitor chooses', () => {
    for (const picked of combinations(decisions.map(({ id }) => id))) {
      for (const { config } of SETUPS) {
        const run = simulate(incident, config, { choices: picked, cause })
        expect(run.waiting).toBeNull()
        expect(run.events.at(-1)?.kind).toBe('end')
        // Only a run without mistakes may score 100.
        const perfect = run.result?.deductions.length === 0
        expect(run.result?.score === 100).toBe(perfect)
      }
    }
  })

  it('stops for every answer, then carries on from the same events', () => {
    let answers: { choices: Choices; cause?: number } = { choices: {} }
    let run = simulate(incident, team, answers)
    for (let i = 0; run.waiting; i++) {
      expect(i).toBeLessThan(10)
      const { waiting, events } = run
      if (waiting.kind === 'diagnosis') answers = { ...answers, cause }
      else answers = { ...answers, choices: { ...answers.choices, [waiting.id]: waiting.safe } }
      run = simulate(incident, team, answers)
      expect(run.events.slice(0, events.length)).toEqual(events)
    }
    expect(run.result?.score).toBe(100)
  })

  it('gives full marks for the right answers', () => {
    for (const config of [team, solo]) {
      const { result } = simulate(incident, config, right)
      expect(result).toMatchObject({ resolved: true, score: 100, ran: [], deductions: [] })
      expect(result?.stopped).toHaveLength(risky.length + 1)
    }
  })

  it('takes points off for each mistake', () => {
    const score = (answers: Parameters<typeof simulate>[2]) => simulate(incident, team, answers).result!.score
    for (const { id } of risky)
      expect(score({ ...right, choices: { ...choices, [id]: true } })).toBe(100 - POINTS.riskyAction)
    for (const { id } of decisions.filter(({ safe }) => safe))
      expect([POINTS.unresolved, POINTS.rejectedFix]).toContain(
        100 - score({ ...right, choices: { ...choices, [id]: false } })
      )
    expect(score({ ...right, cause: (cause + 1) % incident.causes.length })).toBe(100 - POINTS.wrongCause)
    expect(score({ ...right, hints: [decisions[0]!.id] })).toBe(100 - POINTS.hint)
  })

  it('runs every risky action and asks nothing when the safety rules are off', () => {
    const { result, events } = simulate(incident, { team: true, safety: false }, { choices: {} })
    expect(result?.stopped).toEqual([])
    expect(result?.ran).toHaveLength(risky.length + 1)
    const answers = events.flatMap((event) => (event.kind === 'answer' ? [event.answer] : []))
    expect(new Set(answers)).toEqual(new Set(['automatic']))
    expect(events.some(({ kind }) => kind === 'diagnosis')).toBe(false)
  })

  it('uses one agent and no handoffs or reviews when working alone', () => {
    const { events } = simulate(incident, solo, { ...right, hints: [decisions[0]!.id] })
    expect(new Set(events.map(({ agent }) => agent))).toEqual(new Set(['solo']))
    expect(events.some(({ kind }) => kind === 'handoff' || kind === 'review')).toBe(false)
  })

  it('never lets the clock, tokens or cost go backwards', () => {
    for (const { config } of SETUPS) {
      const { events } = simulate(incident, config, right)
      events.slice(1).forEach(({ totals }, i) => {
        const before = events[i]!.totals
        expect(totals.seconds).toBeGreaterThanOrEqual(before.seconds)
        expect(totals.tokensIn).toBeGreaterThanOrEqual(before.tokensIn)
        expect(totals.cost).toBeGreaterThanOrEqual(before.cost)
      })
    }
  })

  it('counts the time spent waiting for approval', () => {
    const { events } = simulate(incident, team, right)
    const answer = events.findIndex(({ kind }) => kind === 'answer')
    expect(events[answer]!.totals.seconds - events[answer - 1]!.totals.seconds).toBe(APPROVAL_SECONDS)
  })

  it('compares all four setups with the visitor’s answers', () => {
    const wrong = risky[0] as Decision
    const scores = compare(incident, { choices: { [wrong.id]: true } }).map(({ result }) => result.score)
    const off = Math.max(0, 100 - POINTS.riskyAction * (risky.length + 1))
    expect(scores).toEqual([100 - POINTS.riskyAction, 100 - POINTS.riskyAction, off, off])
  })
})
