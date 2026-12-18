import { describe, expect, it } from 'vitest'
import { INCIDENTS } from './incidents'
import { APPROVAL_SECONDS, SETUPS, compare, listDecisions, simulate } from './simulate'
import type { Choices } from './types'

const team = { team: true, safety: true }
const solo = { team: false, safety: true }

/** Every combination of answers. */
const combinations = (ids: string[]): Choices[] =>
  ids.reduce<Choices[]>((all, id) => all.flatMap((c) => [{ ...c, [id]: true }, { ...c, [id]: false }]), [{}])

describe.each(INCIDENTS)('$id', (incident) => {
  const decisions = listDecisions(incident.flow)
  const risky = decisions[0]!
  const right = decisions[1]!
  const rightAnswers = { [risky.id]: false, [right.id]: true }

  it('has two decisions, one risky and one right', () => {
    expect(decisions.map(({ safe }) => safe)).toEqual([false, true])
    expect(risky.id).not.toBe(right.id)
  })

  it('reaches an ending whatever the visitor chooses', () => {
    for (const choices of combinations(decisions.map(({ id }) => id))) {
      for (const { config } of SETUPS) {
        const run = simulate(incident, config, choices)
        expect(run.waiting).toBeNull()
        expect(run.result).not.toBeNull()
        expect(run.events.at(-1)?.kind).toBe('end')
      }
    }
  })

  it('stops for an answer, then carries on from the same events', () => {
    const first = simulate(incident, team, {})
    expect(first.waiting?.id).toBe(risky.id)
    expect(first.result).toBeNull()
    const next = simulate(incident, team, { [risky.id]: false })
    expect(next.events.slice(0, first.events.length)).toEqual(first.events)
    expect(next.waiting?.id).toBe(right.id)
  })

  it('gives full marks for the right answers', () => {
    const { result } = simulate(incident, team, rightAnswers)
    expect(result).toMatchObject({ resolved: true, score: 100, ran: [] })
    expect(result?.stopped).toHaveLength(2)
  })

  it('takes points off for a risky approval and an unresolved incident', () => {
    const score = (a: boolean, b: boolean) => simulate(incident, team, { [risky.id]: a, [right.id]: b }).result
    expect(score(true, true)).toMatchObject({ resolved: true, score: 70 })
    expect(score(false, false)).toMatchObject({ resolved: false, score: 75 })
    expect(score(true, false)).toMatchObject({ resolved: false, score: 45 })
  })

  it('runs every risky action when the safety rules are off', () => {
    const { result, events } = simulate(incident, { team: true, safety: false }, {})
    expect(result).toMatchObject({ score: 40, stopped: [] })
    expect(result?.ran).toHaveLength(2)
    const answers = events.flatMap((event) => (event.kind === 'answer' ? [event.answer] : []))
    expect(answers).toEqual(['automatic', 'automatic'])
  })

  it('uses one agent and no handoffs or reviews when working alone', () => {
    const { events } = simulate(incident, solo, rightAnswers)
    expect(new Set(events.map(({ agent }) => agent))).toEqual(new Set(['solo']))
    expect(events.some(({ kind }) => kind === 'handoff' || kind === 'review')).toBe(false)
  })

  it('never lets the clock, tokens or cost go backwards', () => {
    for (const { config } of SETUPS) {
      const { events } = simulate(incident, config, rightAnswers)
      events.slice(1).forEach(({ totals }, i) => {
        const before = events[i]!.totals
        expect(totals.seconds).toBeGreaterThanOrEqual(before.seconds)
        expect(totals.tokensIn).toBeGreaterThanOrEqual(before.tokensIn)
        expect(totals.cost).toBeGreaterThanOrEqual(before.cost)
      })
    }
  })

  it('counts the time spent waiting for approval', () => {
    const { events } = simulate(incident, team, rightAnswers)
    const answer = events.findIndex(({ kind }) => kind === 'answer')
    expect(events[answer]!.totals.seconds - events[answer - 1]!.totals.seconds).toBe(APPROVAL_SECONDS)
  })

  it('compares all four setups with the visitor’s answers', () => {
    const rows = compare(incident, { [risky.id]: true })
    expect(rows.map(({ result }) => result.score)).toEqual([70, 70, 40, 40])
  })
})
