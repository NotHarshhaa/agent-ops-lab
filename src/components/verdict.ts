import { CircleCheck, CircleHelp, Hand, OctagonX, type LucideIcon } from 'lucide-react'
import type { Verdict } from '@/lib/guard/engine.mjs'

export const VERDICTS: Record<
  Verdict | 'unknown',
  { label: string; title: string; detail: string; icon: LucideIcon; tone: string }
> = {
  block: {
    label: 'Block',
    title: 'Don’t let an agent run this',
    detail: 'At least one command can do damage that’s hard to undo.',
    icon: OctagonX,
    tone: 'bg-error-container text-error-container-foreground'
  },
  ask: {
    label: 'Ask',
    title: 'Ask a person first',
    detail: 'It can change something, so someone should read it before it runs.',
    icon: Hand,
    tone: 'bg-warning-container text-warning-container-foreground'
  },
  unknown: {
    label: 'No rule',
    title: 'No rule covers all of this',
    detail: 'Read it yourself before an agent runs it.',
    icon: CircleHelp,
    tone: 'bg-tertiary-container text-tertiary-container-foreground'
  },
  allow: {
    label: 'Allow',
    title: 'Fine to run',
    detail: 'It only looks around, or stays on your machine.',
    icon: CircleCheck,
    tone: 'bg-primary-container text-primary-container-foreground'
  }
}
