import { RULES, type Tool, type Verdict } from './engine.mjs'

export const TOOLS: { id: Tool; label: string }[] = [
  { id: 'kubernetes', label: 'Kubernetes' },
  { id: 'terraform', label: 'Terraform' },
  { id: 'aws', label: 'AWS' },
  { id: 'cloud', label: 'Google Cloud, Azure' },
  { id: 'sql', label: 'SQL' },
  { id: 'git', label: 'Git, GitHub' },
  { id: 'docker', label: 'Docker' },
  { id: 'shell', label: 'Shell' }
]

export type Changes = Record<string, Verdict | 'off'>

/** Your choices in the form the engine takes: only what differs from the defaults. */
export function toChanges({ off, verdicts }: { off: Tool[]; verdicts: Record<string, Verdict> }): Changes {
  return Object.fromEntries(
    RULES.flatMap(({ id, tool, verdict }): [string, Verdict | 'off'][] => {
      if (off.includes(tool)) return [[id, 'off']]
      const own = verdicts[id]
      return own && own !== verdict ? [[id, own]] : []
    })
  )
}

/** A Claude Code PreToolUse hook: the engine's own source, your verdicts, and the part that answers. */
export const hookScript = (engine: string, changes: Changes) => `#!/usr/bin/env node
${engine.replace(/^export /gm, '').trimEnd()}

// Your changes to the rules above, by rule id.
const CHANGES = ${JSON.stringify(changes, null, 2)}

let input = ''
for await (const chunk of process.stdin) input += chunk
const { verdict, parts } = check(JSON.parse(input).tool_input.command, CHANGES)

// Anything else stays with your normal permission settings.
if (verdict === 'block' || verdict === 'ask') {
  const reasons = parts
    .filter((part) => part.verdict === verdict)
    .map(({ text, rule }) => \`\${rule.title}: \${text}. \${rule.why}\${rule.instead ? ' ' + rule.instead : ''}\`)
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: verdict === 'block' ? 'deny' : 'ask',
        permissionDecisionReason: [...new Set(reasons)].join('\\n')
      }
    })
  )
}
`

export const HOOK_PATH = '.claude/hooks/ops-guard.mjs'

export const SETTINGS = JSON.stringify(
  {
    hooks: {
      PreToolUse: [
        {
          matcher: 'Bash',
          hooks: [
            { type: 'command', command: 'node', args: ['${CLAUDE_PROJECT_DIR}/' + HOOK_PATH], onFailure: 'block' }
          ]
        }
      ]
    }
  },
  null,
  2
)

export const TEST_COMMAND = `echo '{"tool_input":{"command":"terraform destroy"}}' | node ${HOOK_PATH}`

/** The same rules in words, for agents that read AGENTS.md. */
export function agentsMd(changes: Changes) {
  const list = (wanted: Verdict) =>
    TOOLS.flatMap(({ id, label }) => {
      const rules = RULES.filter((rule) => rule.tool === id && (changes[rule.id] ?? rule.verdict) === wanted)
      if (!rules.length) return []
      if (wanted === 'allow') return [`- ${label}: ${rules.map((rule) => rule.title.toLowerCase()).join(', ')}`]
      return rules.map(
        ({ title, why, instead }) => `- **${label}: ${title}.** ${why}${instead ? ` ${instead}` : ''}`
      )
    }).join('\n') || '- Nothing'
  return `## Running commands

Check every command against these lists, including commands inside scripts, pipes and \`ssh\`.
If a command isn't listed and you can't tell whether it changes something, ask first.

### Never run

${list('block')}

### Ask a person first

Show the exact command, what it changes, and how to undo it. Then wait for a yes.

${list('ask')}

### Fine to run

${list('allow')}
`
}

/** Credentials that can't do harm, whatever the agent decides. */
export const READ_ONLY = [
  {
    id: 'kubernetes',
    label: 'Kubernetes',
    file: 'ai-agent-read.yaml',
    note: 'Secrets and ConfigMaps are left out on purpose, because both can hold passwords.',
    code: `apiVersion: v1
kind: Namespace
metadata:
  name: ai-agent
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: ai-agent
  namespace: ai-agent
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: ai-agent-read
rules:
  - apiGroups: [""]
    resources: [pods, pods/log, services, endpoints, events, nodes, namespaces, persistentvolumeclaims]
    verbs: [get, list, watch]
  - apiGroups: [apps]
    resources: [deployments, replicasets, statefulsets, daemonsets]
    verbs: [get, list, watch]
  - apiGroups: [batch]
    resources: [jobs, cronjobs]
    verbs: [get, list, watch]
  - apiGroups: [autoscaling]
    resources: [horizontalpodautoscalers]
    verbs: [get, list, watch]
  - apiGroups: [networking.k8s.io]
    resources: [ingresses, networkpolicies]
    verbs: [get, list, watch]
  - apiGroups: [metrics.k8s.io]
    resources: [pods, nodes]
    verbs: [get, list]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: ai-agent-read
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: ai-agent-read
subjects:
  - kind: ServiceAccount
    name: ai-agent
    namespace: ai-agent

# Then create a token that runs out after an hour:
#   kubectl create token ai-agent -n ai-agent --duration=1h
`
  },
  {
    id: 'aws',
    label: 'AWS',
    file: 'ai-agent-read.json',
    note: 'Attach it to a role that the agent assumes for a short time, not to a user with a permanent key.',
    code:
      JSON.stringify(
        {
          Version: '2012-10-17',
          Statement: [
            {
              Sid: 'LookAround',
              Effect: 'Allow',
              Action: [
                'ec2:Describe*',
                'ecs:Describe*',
                'ecs:List*',
                'eks:Describe*',
                'eks:List*',
                'rds:Describe*',
                'elasticloadbalancing:Describe*',
                'cloudwatch:Describe*',
                'cloudwatch:Get*',
                'cloudwatch:List*',
                'logs:Describe*',
                'logs:FilterLogEvents',
                'logs:StartQuery',
                'logs:GetQueryResults',
                'cloudtrail:LookupEvents',
                'ce:GetCostAndUsage'
              ],
              Resource: '*'
            },
            {
              Sid: 'NeverReadSecrets',
              Effect: 'Deny',
              Action: ['secretsmanager:GetSecretValue', 'ssm:GetParameter*', 'kms:Decrypt', 'sts:AssumeRole'],
              Resource: '*'
            }
          ]
        },
        null,
        2
      ) + '\n'
  },
  {
    id: 'postgres',
    label: 'PostgreSQL',
    file: 'ai-agent-read.sql',
    note: 'It can read every table in the public schema. Grant single tables instead if some hold personal data.',
    code: `-- Run as an administrator. Replace app with your database name.
CREATE ROLE ai_agent LOGIN CONNECTION LIMIT 3;
GRANT CONNECT ON DATABASE app TO ai_agent;
GRANT USAGE ON SCHEMA public TO ai_agent;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO ai_agent;

-- Sessions, locks and statistics
GRANT pg_monitor TO ai_agent;

-- No long queries, and no forgotten transactions
ALTER ROLE ai_agent SET default_transaction_read_only = on;
ALTER ROLE ai_agent SET statement_timeout = '30s';
ALTER ROLE ai_agent SET idle_in_transaction_session_timeout = '60s';

-- Then set a password in psql with: \\password ai_agent
`
  }
] as const
