import { Bot, GitCompare, Search, ShieldCheck, Siren, Wrench, type LucideIcon } from 'lucide-react'
import { AGENT_NAMES } from '@/lib/agent-names'
import type { AgentId } from '@/lib/types'
import { cn } from '@/lib/utils'

export const AGENTS: Record<AgentId, { name: string; job: string; icon: LucideIcon; shape: string; ink: string }> = {
  triage: {
    name: AGENT_NAMES.triage,
    job: 'Sizes up the problem',
    icon: Siren,
    shape: 'bg-warning-container',
    ink: 'text-warning-container-foreground'
  },
  investigator: {
    name: AGENT_NAMES.investigator,
    job: 'Reads logs and metrics',
    icon: Search,
    shape: 'bg-primary-container',
    ink: 'text-primary-container-foreground'
  },
  tracker: {
    name: AGENT_NAMES.tracker,
    job: 'Checks what changed',
    icon: GitCompare,
    shape: 'bg-tertiary-container',
    ink: 'text-tertiary-container-foreground'
  },
  fixer: {
    name: AGENT_NAMES.fixer,
    job: 'Suggests and runs fixes',
    icon: Wrench,
    shape: 'bg-primary',
    ink: 'text-primary-foreground'
  },
  reviewer: {
    name: AGENT_NAMES.reviewer,
    job: 'Questions every fix',
    icon: ShieldCheck,
    shape: 'bg-foreground',
    ink: 'text-background'
  },
  solo: { name: AGENT_NAMES.solo, job: 'Does every job', icon: Bot, shape: 'bg-primary', ink: 'text-primary-foreground' }
}

export function AgentBadge({ id, working }: { id: AgentId; working?: boolean }) {
  const { icon: Icon, shape, ink } = AGENTS[id]
  return (
    <span aria-hidden className="relative grid size-10 shrink-0 place-items-center">
      <span
        className={cn('absolute inset-0 shape-cookie', shape, working && 'motion-safe:animate-[spin_5s_linear_infinite]')}
      />
      <Icon className={cn('relative size-5', ink)} />
    </span>
  )
}
