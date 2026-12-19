export type CostInput = {
  /** Model calls in one task. */
  calls: number
  /** Instructions and tool definitions sent with every call. */
  start: number
  /** Tool output read after each call. */
  reads: number
  /** Text the model writes in each call. */
  writes: number
  /** How many agents share the calls. */
  agents: number
  runsPerDay: number
  /** Dollars per million tokens. */
  inputPrice: number
  outputPrice: number
}

/** What a summary from one agent to the next adds to its context. */
export const HANDOFF_TOKENS = 300
/** Cached input costs about a tenth to read and a quarter more to write with common providers. */
export const CACHE = { read: 0.1, write: 1.25 }

/** Every call sends the whole conversation again, so each one is larger than the last. */
export function estimate({ calls, start, reads, writes, agents, runsPerDay, inputPrice, outputPrice }: CostInput) {
  const sent: number[] = []
  let cached = 0
  const team = Math.min(agents, calls)
  for (let agent = 0; agent < team; agent++) {
    const share = Math.floor(calls / team) + (agent < calls % team ? 1 : 0)
    let context = start + (agent ? HANDOFF_TOKENS : 0)
    let before = 0
    for (let i = 0; i < share; i++) {
      sent.push(context)
      cached += before * CACHE.read + (context - before) * CACHE.write
      before = context
      context += writes + reads
    }
  }
  const total = sent.reduce((sum, tokens) => sum + tokens, 0)
  const output = calls * writes
  const price = (input: number) => (input * inputPrice + output * outputPrice) / 1_000_000
  const perRun = price(total)
  const perRunCached = price(cached)
  return {
    sent,
    tokensIn: total,
    tokensOut: output,
    perRun,
    perRunCached,
    perMonth: perRun * runsPerDay * 30,
    perMonthCached: perRunCached * runsPerDay * 30
  }
}
