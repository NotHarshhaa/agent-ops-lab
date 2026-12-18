# Agent Ops Lab

A simulator where AI agents handle a production incident and you decide which of their fixes are safe to run. Made for [agents.harshhaareddy.com](https://agents.harshhaareddy.com).

Everything is scripted. No AI model is called, no API key is needed, and no real system is touched.

## Incidents

| Incident | What is going on |
| --- | --- |
| Checkout keeps crashing | Kubernetes pods run out of memory after a release |
| A release froze payments | A database migration waits behind a forgotten transaction |
| The cloud bill jumped | S3 traffic starts going through a paid NAT gateway |

## What you can change

- **Team or one agent.** Five specialists hand work to each other, or one agent does everything.
- **Safety rules on or off.** With the rules on, some actions are blocked and the rest wait for your approval. With them off, every action runs.

At the end you get a score, a lesson for each decision, and the same incident compared across all four setups.

## Run it

```sh
npm install
npm run dev
```

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## How it works

`src/lib/simulate.ts` plays an incident from its script. The same choices always give the same run, so the page replays it after each decision and shows the events one at a time.

Step times and output sizes are estimates written into each script. Tokens and cost are calculated from them: every model call sends the agent's whole conversation again, so input grows with each step. The assumptions are constants at the top of that file.

## Add an incident

1. Create a file in `src/lib/incidents` that exports an `Incident`. The types are in `src/lib/types.ts`.
2. Give it one blocked action and two decisions: first a risky one, then the right fix. The tests expect that shape.
3. Add it to the list in `src/lib/incidents/index.ts`.
