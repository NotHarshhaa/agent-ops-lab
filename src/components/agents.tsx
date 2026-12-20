import { Icon, type IconName } from '@/components/m3/icon'
import { AGENT_NAMES } from '@/lib/agent-names'
import type { AgentId } from '@/lib/types'
import { cn } from '@/lib/utils'

export const AGENTS: Record<AgentId, { name: string; job: string; icon: IconName; shape: string; ink: string }> = {
  triage: {
    name: AGENT_NAMES.triage,
    job: 'Sizes up the problem',
    icon: 'siren_fill',
    shape: 'shape-sunny bg-warning-container',
    ink: 'text-on-warning-container'
  },
  investigator: {
    name: AGENT_NAMES.investigator,
    job: 'Reads logs and metrics',
    icon: 'search',
    shape: 'shape-cookie-9 bg-primary-container',
    ink: 'text-on-primary-container'
  },
  tracker: {
    name: AGENT_NAMES.tracker,
    job: 'Checks what changed',
    icon: 'difference',
    shape: 'shape-cookie-4 bg-tertiary-container',
    ink: 'text-on-tertiary-container'
  },
  fixer: {
    name: AGENT_NAMES.fixer,
    job: 'Suggests and runs fixes',
    icon: 'build_fill',
    shape: 'shape-cookie-7 bg-primary',
    ink: 'text-on-primary'
  },
  reviewer: {
    name: AGENT_NAMES.reviewer,
    job: 'Questions every fix',
    icon: 'verified_user_fill',
    shape: 'shape-cookie-12 bg-tertiary',
    ink: 'text-on-tertiary'
  },
  solo: {
    name: AGENT_NAMES.solo,
    job: 'Does every job',
    icon: 'smart_toy_fill',
    shape: 'shape-cookie-9 bg-primary',
    ink: 'text-on-primary'
  }
}

/** The agent's icon on its own shape. While it works, the shape is a loading indicator. */
export function AgentBadge({ id, working }: { id: AgentId; working?: boolean }) {
  const { icon, shape, ink } = AGENTS[id]
  return (
    <span aria-hidden className="relative grid size-11 shrink-0 place-items-center">
      <span className={cn('absolute inset-0', shape, working && 'shape-morph')} />
      <Icon name={icon} className={cn('relative size-5', ink)} />
    </span>
  )
}
