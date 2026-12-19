import type { AgentId } from './types'

export const AGENT_NAMES: Record<AgentId, string> = {
  triage: 'Triage',
  investigator: 'Investigator',
  tracker: 'Change tracker',
  fixer: 'Fixer',
  reviewer: 'Reviewer',
  solo: 'Agent'
}
