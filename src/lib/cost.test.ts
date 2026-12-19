import { expect, it } from 'vitest'
import { estimate } from './cost'

const input = { calls: 3, start: 1000, reads: 400, writes: 100, agents: 1, runsPerDay: 10, inputPrice: 3, outputPrice: 15 }

it('sends the whole conversation with every call', () => {
  const result = estimate(input)
  expect(result.sent).toEqual([1000, 1500, 2000])
  expect(result.perRun).toBeCloseTo((4500 * 3 + 300 * 15) / 1e6, 10)
  expect(result.perMonth).toBeCloseTo(result.perRun * 300, 10)
})

it('charges cached input at the lower rate', () => {
  // Writes 1000 + 500 + 500, reads 1000 + 1500.
  expect(estimate(input).perRunCached).toBeCloseTo(((2000 * 1.25 + 2500 * 0.1) * 3 + 300 * 15) / 1e6, 10)
})

it('starts a fresh context for each agent and makes the same number of calls', () => {
  expect(estimate({ ...input, agents: 2 }).sent).toEqual([1000, 1500, 1300])
  expect(estimate({ ...input, agents: 9 }).sent).toHaveLength(3)
})
