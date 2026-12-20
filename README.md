# Agent Ops Lab

Tools for running AI agents on real systems without breaking them. Live at [agents.harshhaareddy.com](https://agents.harshhaareddy.com).

| Page | What it does |
| --- | --- |
| Check | Paste a command, script or SQL. See what it changes, whether you can undo it, and what is safer. |
| Guardrails | Choose what to block and what needs a yes. Download a Claude Code hook, an `AGENTS.md` file, and read-only access for Kubernetes, AWS and PostgreSQL. |
| Incidents | Six made-up outages. Agents collect evidence, you find the cause and decide which fixes may run. Each run ends with a score and a postmortem in Markdown. |
| Cost | What an agent costs per task and per month, and what makes it cheaper. |

Everything runs in the browser. No AI model is called, no command is run, and nothing you paste is sent anywhere.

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

## How the checker works

`src/lib/guard/engine.mjs` holds the rules and the code that applies them. It splits a script into commands the way a shell does, and looks inside `sudo`, `ssh`, `bash -c`, `xargs`, `kubectl exec`, pipes, loops and `$(…)`. The first matching rule decides each command, and the strictest answer wins.

The website and the downloaded hook use this same file, and the tests run the generated hook with Node.

It's a safety net, not a sandbox. It can't see inside scripts or programs, so give an agent read-only credentials too.

### Add a rule

Add an entry to `RULES` in `engine.mjs`. Put dangerous cases before general ones. Then add example commands to `engine.test.ts`.

## How the incidents work

`src/lib/simulate.ts` plays an incident from its script. The same choices always give the same run, so the page replays it after each answer.

Step times and output sizes are estimates written into each script. Tokens and cost are calculated from them.

### Add an incident

1. Create a file in `src/lib/incidents` that exports an `Incident`. The types are in `src/lib/types.ts`.
2. Give it one blocked action, one `diagnosis` step, and both good and bad decisions. Vary the order, so the answers can't be guessed.
3. Add it to the list in `src/lib/incidents/index.ts`. The tests check its shape, and that the checker agrees with its commands.

## How the design works

The interface follows [Material Design 3 Expressive](https://m3.material.io). The components are small React files in `src/components/m3`, with their styles in `src/styles/components.css`.

Colors use the Material roles, such as `bg-primary-container` with `text-on-primary-container`. The four schemes in `src/styles/palettes.css` were generated with `@material/material-color-utilities`. Icons are Material Symbols Rounded, copied into `icon.tsx` one by one to keep the page small.
