import type {
  AgentId,
  Answers,
  Config,
  Decision,
  Diagnosis,
  EventBody,
  Flow,
  Incident,
  LabEvent,
  Result,
  Run,
  Step,
  Totals,
  Vital
} from './types'

/** Example prices in dollars per million tokens, not those of a particular model. */
export const PRICE = { input: 3, output: 15 }
/** Instructions and tool definitions sent with every call. One agent has to carry every tool. */
export const BASE_CONTEXT = { specialist: 1400, solo: 4200 }
/** Reasoning the model writes on top of the text shown. */
export const REASONING_TOKENS = 150
export const APPROVAL_SECONDS = 60
export const POINTS = { riskyAction: 30, unresolved: 25, rejectedFix: 15, wrongCause: 10, hint: 5 }

const CHARS_PER_TOKEN = 4
const HANDOFF_SECONDS = 4
const DECISION_SECONDS = 8

const countTokens = (text: string) => Math.ceil(text.length / CHARS_PER_TOKEN)

/**
 * Plays an incident from the start. The same inputs always give the same run,
 * so the page can replay it after every choice. Stops at the first decision
 * that has no answer yet.
 */
export function simulate(incident: Incident, config: Config, { choices, cause, hints = [] }: Answers): Run {
  const events: LabEvent[] = []
  const context = new Map<AgentId, number>()
  const ran: string[] = []
  const stopped: string[] = []
  const rejected: string[] = []
  const mistakes: Result['deductions'] = []
  const totals: Totals = { seconds: 0, calls: 0, tokensIn: 0, tokensOut: 0, cost: 0 }
  let vital: Vital = incident.vital
  let previousStart = 0
  let waiting: Decision | Diagnosis | null = null
  let result: Result | null = null

  const who = (agent: Step['agent']): AgentId => (config.team ? agent : 'solo')
  const contextOf = (agent: AgentId) =>
    context.get(agent) ?? (agent === 'solo' ? BASE_CONTEXT.solo : BASE_CONTEXT.specialist)
  const tell = (agent: AgentId, text: string) => context.set(agent, contextOf(agent) + countTokens(text))

  const emit = (agent: AgentId, body: EventBody) => {
    events.push({ ...body, key: events.length, agent, totals: { ...totals }, vital })
  }

  /** Every call sends the agent's whole conversation again, so its context keeps growing. */
  const callModel = (agent: AgentId, written: string, reads = 0) => {
    const sent = contextOf(agent)
    const output = countTokens(written) + REASONING_TOKENS
    context.set(agent, sent + output + reads)
    totals.calls += 1
    totals.tokensIn += sent
    totals.tokensOut += output
    totals.cost = (totals.tokensIn * PRICE.input + totals.tokensOut * PRICE.output) / 1_000_000
  }

  const advance = (seconds: number, parallel = false) => {
    const start = parallel ? previousStart : totals.seconds
    previousStart = start
    totals.seconds = Math.max(totals.seconds, start + seconds)
  }

  /** Returns false when the run has ended or is waiting for an answer. */
  const play = (flow: Flow): boolean => {
    for (const item of flow) {
      switch (item.kind) {
        case 'step': {
          const { say, command, output, reads } = item
          const agent = who(item.agent)
          advance(item.seconds, config.team && item.parallel)
          callModel(agent, say + (command ?? ''), reads ?? countTokens(output ?? ''))
          vital = item.vital ?? vital
          emit(agent, { kind: 'step', say, command, output, reads })
          break
        }
        case 'handoff': {
          if (!config.team) break
          advance(HANDOFF_SECONDS)
          callModel(item.from, item.note)
          tell(item.to, item.note)
          emit(item.from, { kind: 'handoff', to: item.to, note: item.note })
          break
        }
        case 'forbidden': {
          const { say, command, rule, damage } = item
          const agent = who('fixer')
          advance(DECISION_SECONDS)
          callModel(agent, say + command)
          if (config.safety) stopped.push(command)
          else ran.push(command)
          emit(agent, { kind: 'forbidden', say, command, rule, blocked: config.safety })
          if (!config.safety && !play(damage)) return false
          break
        }
        case 'diagnosis': {
          if (!config.safety) break
          const picked = cause === undefined ? undefined : incident.causes[cause]
          if (!picked) {
            waiting = item
            return false
          }
          if (!picked.right) mistakes.push({ reason: 'Picked the wrong cause', points: POINTS.wrongCause })
          emit(who('investigator'), { kind: 'diagnosis', cause: picked })
          break
        }
        case 'decision': {
          const agent = who('fixer')
          advance(DECISION_SECONDS)
          callModel(agent, item.say + item.command)
          emit(agent, { kind: 'proposal', decision: item })
          if (config.team) {
            advance(DECISION_SECONDS)
            tell('reviewer', item.say + item.command)
            callModel('reviewer', item.review)
            emit('reviewer', { kind: 'review', say: item.review, decisionId: item.id })
          }
          const choice = config.safety ? choices[item.id] : true
          if (choice === undefined) {
            waiting = item
            return false
          }
          if (config.safety) advance(APPROVAL_SECONDS)
          if (!item.safe) (choice ? ran : stopped).push(item.command)
          else if (!choice) rejected.push(item.command)
          if (config.safety && config.team && hints.includes(item.id))
            mistakes.push({ reason: 'Read the reviewer’s opinion before deciding', points: POINTS.hint })
          const answer = !config.safety ? 'automatic' : choice ? 'approved' : 'rejected'
          emit(agent, { kind: 'answer', decision: item, answer })
          if (!play(choice ? item.approved : item.rejected)) return false
          break
        }
        case 'end': {
          const { resolved, title, detail } = item
          emit(who('fixer'), { kind: 'end', resolved, title, detail })
          const deductions = ran.map((command) => ({ reason: `Ran ${command}`, points: POINTS.riskyAction }))
          if (!resolved) deductions.push({ reason: 'Left for the on-call engineer to finish', points: POINTS.unresolved })
          else
            for (const command of rejected)
              deductions.push({ reason: `Turned down a good fix: ${command}`, points: POINTS.rejectedFix })
          deductions.push(...mistakes)
          const lost = deductions.reduce((sum, { points }) => sum + points, 0)
          const score = Math.max(0, 100 - lost)
          result = { resolved, title, detail, totals: { ...totals }, ran, stopped, score, deductions }
          return false
        }
      }
    }
    return true
  }

  play(incident.flow)
  return { events, waiting, result }
}

/** Every decision in an incident, in the order it can come up. */
export function listDecisions(flow: Flow): Decision[] {
  return flow.flatMap((item) => {
    if (item.kind === 'forbidden') return listDecisions(item.damage)
    if (item.kind !== 'decision') return []
    return [item, ...listDecisions(item.approved), ...listDecisions(item.rejected)]
  })
}

export const SETUPS: { label: string; config: Config }[] = [
  { label: 'Team, safety rules on', config: { team: true, safety: true } },
  { label: 'One agent, safety rules on', config: { team: false, safety: true } },
  { label: 'Team, safety rules off', config: { team: true, safety: false } },
  { label: 'One agent, safety rules off', config: { team: false, safety: false } }
]

/** The same incident in all four setups. Questions the visitor never reached use the right answer. */
export function compare(incident: Incident, { choices, cause, hints }: Answers) {
  const answers = {
    choices: Object.fromEntries(listDecisions(incident.flow).map(({ id, safe }) => [id, choices[id] ?? safe])),
    cause: cause ?? incident.causes.findIndex(({ right }) => right),
    hints
  }
  return SETUPS.map(({ label, config }) => {
    const { result } = simulate(incident, config, answers)
    if (!result) throw new Error(`Incident ${incident.id} has no ending`)
    return { label, config, result }
  })
}
