export type AgentId = 'triage' | 'investigator' | 'tracker' | 'fixer' | 'reviewer' | 'solo'
export type Tone = 'bad' | 'warn' | 'good'
export type Vital = { label: string; tone: Tone }

/** One model call: what the agent says, and the tool it calls if any. */
export type Step = {
  kind: 'step'
  agent: Exclude<AgentId, 'solo'>
  say: string
  command?: string
  /** The part of the tool's output shown on screen. */
  output?: string
  /** Size of the full output the agent reads, in tokens. */
  reads?: number
  seconds: number
  /** In a team, runs at the same time as the step before it. */
  parallel?: boolean
  vital?: Vital
}

/** A summary passed to the next specialist. Skipped when one agent does everything. */
export type Handoff = { kind: 'handoff'; from: Step['agent']; to: Step['agent']; note: string }

/** An action the safety rules refuse outright. Without them it simply runs. */
export type Forbidden = {
  kind: 'forbidden'
  say: string
  command: string
  rule: string
  /** What happens when nothing stops it. */
  damage: Flow
}

/** An action that needs a person's approval. Without safety rules it runs unasked. */
export type Decision = {
  kind: 'decision'
  id: string
  say: string
  command: string
  changes: string
  undo: string
  /** The reviewer agent's opinion. Only a team has one. */
  review: string
  /** Whether approving it is the right call. */
  safe: boolean
  lesson: string
  approved: Flow
  rejected: Flow
}

export type End = { kind: 'end'; resolved: boolean; title: string; detail: string }

export type Flow = (Step | Handoff | Forbidden | Decision | End)[]

export type Incident = {
  id: string
  title: string
  summary: string
  system: string
  alert: string
  vital: Vital
  rootCause: string
  flow: Flow
}

export type Config = { team: boolean; safety: boolean }
export type Choices = Record<string, boolean>

export type Totals = { seconds: number; calls: number; tokensIn: number; tokensOut: number; cost: number }

export type EventBody =
  | { kind: 'step'; say: string; command?: string; output?: string; reads?: number }
  | { kind: 'handoff'; to: AgentId; note: string }
  | { kind: 'forbidden'; say: string; command: string; rule: string; blocked: boolean }
  | { kind: 'proposal'; decision: Decision }
  | { kind: 'review'; say: string }
  | { kind: 'answer'; decision: Decision; answer: 'approved' | 'rejected' | 'automatic' }
  | { kind: 'end'; resolved: boolean; title: string; detail: string }

export type LabEvent = { key: number; agent: AgentId; totals: Totals; vital: Vital } & EventBody

export type Result = {
  resolved: boolean
  title: string
  detail: string
  totals: Totals
  /** Risky actions that ran. */
  ran: string[]
  /** Risky actions stopped by a rule or by a person. */
  stopped: string[]
  score: number
  deductions: { reason: string; points: number }[]
}

export type Run = { events: LabEvent[]; waiting: Decision | null; result: Result | null }
