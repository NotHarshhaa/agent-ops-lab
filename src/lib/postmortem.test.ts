import { expect, test } from 'vitest'
import { INCIDENTS } from './incidents'
import { postmortem } from './postmortem'
import { simulate } from './simulate'

test('the postmortem says when the incident started', () => {
  const incident = INCIDENTS[0]
  const config = { team: true, safety: false }
  const { events, result } = simulate(incident, config, { choices: {} })
  expect(result).not.toBeNull()
  const report = postmortem(incident, config, events, result!, new Date(2026, 2, 5, 14, 30))
  expect(report).toMatch(/\| Started \| Mar 5, 2026, 2:30\sPM \|/)
})
