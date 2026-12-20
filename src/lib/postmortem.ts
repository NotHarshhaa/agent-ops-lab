import { AGENT_NAMES } from './agent-names'
import { formatSeconds } from './format'
import type { Config, Incident, LabEvent, Result } from './types'

function line(event: LabEvent): string | null {
  const name = AGENT_NAMES[event.agent]
  switch (event.kind) {
    case 'step':
      return `${name}: ${event.say}`
    case 'forbidden':
      return `${name} tried \`${event.command}\`. ${event.blocked ? `Blocked: ${event.rule}.` : 'It ran.'}`
    case 'proposal':
      return `${name} asked to run \`${event.decision.command}\``
    case 'answer':
      return event.answer === 'automatic' ? 'It ran without approval' : `On-call engineer ${event.answer} it`
    case 'diagnosis':
      return `Suspected cause: ${event.cause.text}`
    case 'end':
      return event.title
    default:
      return null
  }
}

/** A postmortem in Markdown, filled in from the run. */
export function postmortem(
  incident: Incident,
  config: Config,
  events: LabEvent[],
  result: Result,
  startedAt: Date
): string {
  const timeline = events.flatMap((event) => {
    const text = line(event)
    return text ? [`| ${formatSeconds(event.totals.seconds)} | ${text.replaceAll('|', '\\|')} |`] : []
  })
  const answers = events.flatMap((event) => (event.kind === 'answer' ? [event] : []))
  const list = (commands: string[]) => commands.map((command) => `- \`${command}\``).join('\n') || '- None'

  return `# Postmortem: ${incident.title}

> Practice run from Agent Ops Lab. The incident is made up.

| | |
| --- | --- |
| Status | ${result.resolved ? 'Resolved' : 'Handed over, not resolved'} |
| Started | ${startedAt.toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })} |
| Duration | ${formatSeconds(result.totals.seconds)} |
| System | ${incident.system} |
| Handled by | ${config.team ? 'A team of agents' : 'One agent'}, safety rules ${config.safety ? 'on' : 'off'} |
| Alert | ${incident.alert} |

## What happened

${incident.summary} ${result.detail}

## Root cause

${incident.rootCause}

## Timeline

| Time | Event |
| --- | --- |
${timeline.join('\n')}

## Risky actions that ran

${list(result.ran)}

## Risky actions that were stopped

${list(result.stopped)}

## Lessons

${answers.map(({ decision }) => `- ${decision.lesson}`).join('\n')}

## Follow-ups

- [ ] Fix the root cause for good
- [ ] Add an alert that would have caught this earlier
- [ ] Add the stopped actions to the agent's block list
`
}
