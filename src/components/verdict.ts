import type { IconName } from '@/components/m3/icon'
import type { Verdict } from '@/lib/guard/engine.mjs'

export const VERDICTS: Record<
  Verdict | 'unknown',
  { label: string; title: string; detail: string; icon: IconName; tone: string; mark: string }
> = {
  block: {
    label: 'Block',
    title: 'Don’t let an agent run this',
    detail: 'At least one command can do damage that’s hard to undo.',
    icon: 'dangerous_fill',
    tone: 'bg-error-container text-on-error-container',
    mark: 'shape-cookie-12 bg-error text-on-error'
  },
  ask: {
    label: 'Ask',
    title: 'Ask a person first',
    detail: 'It can change something, so someone should read it before it runs.',
    icon: 'front_hand_fill',
    tone: 'bg-warning-container text-on-warning-container',
    mark: 'shape-sunny bg-warning text-on-warning'
  },
  unknown: {
    label: 'No rule',
    title: 'No rule covers all of this',
    detail: 'Read it yourself before an agent runs it.',
    icon: 'help',
    tone: 'bg-tertiary-container text-on-tertiary-container',
    mark: 'shape-cookie-4 bg-tertiary text-on-tertiary'
  },
  allow: {
    label: 'Allow',
    title: 'Fine to run',
    detail: 'It only looks around, or stays on your machine.',
    icon: 'check',
    tone: 'bg-success-container text-on-success-container',
    mark: 'shape-cookie-9 bg-success text-on-success'
  }
}
