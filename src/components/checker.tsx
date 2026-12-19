'use client'

import { useId, useMemo, useState } from 'react'
import Link from 'next/link'
import { CopyButton } from '@/components/copy'
import { VERDICTS } from '@/components/verdict'
import { check, type Part } from '@/lib/guard/engine.mjs'
import { toChanges } from '@/lib/guard/exports'
import { usePolicy } from '@/lib/store'
import { cn } from '@/lib/utils'

const EXAMPLES = [
  {
    label: 'Kubernetes',
    code: `kubectl get pods -n shop
kubectl delete pods --all -n shop
kubectl rollout undo deployment/web -n shop`
  },
  {
    label: 'SQL',
    code: `SELECT count(*) FROM users WHERE plan = 'trial';
UPDATE users SET plan = 'free';
ALTER TABLE payments ADD COLUMN region text;`
  },
  {
    label: 'Terraform',
    code: `terraform plan -out=tfplan
terraform apply -auto-approve`
  },
  {
    label: 'AWS',
    code: `aws rds describe-db-instances
aws s3 sync ./site s3://shop-site --delete
aws iam create-access-key --user-name deploy`
  },
  {
    label: 'Hidden commands',
    code: `ssh web-1 "sudo systemctl restart nginx && sudo reboot"
echo "cleaned up $(kubectl delete ns staging)"`
  }
]

const report = (parts: Part[]) =>
  parts
    .map(({ text, verdict, rule }) => {
      const head = `- **${VERDICTS[verdict].label}** \`${text}\``
      return rule && verdict !== 'allow' ? `${head}\n  ${rule.title}. ${rule.why}` : head
    })
    .join('\n')

export function Checker() {
  const id = useId()
  const [text, setText] = useState(EXAMPLES[0]!.code)
  const [policy] = usePolicy()
  const changes = useMemo(() => toChanges(policy), [policy])
  const { verdict, parts } = useMemo(() => check(text, changes, true), [text, changes])
  const { title, detail, icon: Icon, tone } = VERDICTS[verdict]

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col rounded-2xl bg-card p-5 sm:p-6">
        <label htmlFor={id} className="text-lg font-semibold">
          Paste a command, script or SQL
        </label>
        <textarea
          id={id}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={7}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className="field styled-scrollbar mt-3 grow resize-y px-4 py-3.5 font-mono leading-relaxed sm:text-sm"
        />
        <div role="group" aria-label="Examples" className="mt-3 flex flex-wrap gap-1.5">
          {EXAMPLES.map(({ label, code }) => (
            <button
              key={label}
              type="button"
              aria-pressed={text === code}
              onClick={() => setText(code)}
              className={cn(
                'min-h-11 rounded-xl px-3.5 text-sm font-medium transition-[border-radius,background-color,color] duration-200',
                text === code
                  ? 'rounded-3xl bg-primary text-primary-foreground'
                  : 'bg-tonal text-tonal-foreground hover:rounded-2xl'
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Nothing is run, and what you paste never leaves this page.
          {Object.keys(changes).length > 0 && (
            <>
              {' '}
              This uses{' '}
              <Link href="/guardrails" className="font-medium text-foreground underline underline-offset-2">
                your own rules
              </Link>
              .
            </>
          )}
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        {parts.length === 0 ? (
          <p className="grid min-h-40 grow place-items-center rounded-2xl bg-card p-6 text-center text-muted-foreground">
            Paste something to see what it would do.
          </p>
        ) : (
          <>
            <div role="status" className={cn('flex items-start gap-4 rounded-2xl p-5 transition-colors', tone)}>
              <Icon aria-hidden className="mt-0.5 size-8 shrink-0" />
              <div className="min-w-0">
                <p className="font-heading text-2xl leading-tight font-semibold">{title}</p>
                <p className="mt-1">{detail}</p>
              </div>
            </div>
            <ol aria-label="Each command" className="group-list">
              {parts.map((part, i) => (
                <PartRow key={i} part={part} />
              ))}
            </ol>
            <CopyButton text={report(parts)} label="Copy as a review comment" className="self-start" />
          </>
        )}
      </div>
    </div>
  )
}

function PartRow({ part: { text, verdict, rule } }: { part: Part }) {
  const { label, tone } = VERDICTS[verdict]
  return (
    <li className="p-4">
      <div className="flex items-start gap-3">
        <span className={cn('w-16 shrink-0 rounded-full py-0.5 text-center text-xs font-semibold', tone)}>{label}</span>
        <p className="min-w-0 font-mono text-sm wrap-anywhere">{text}</p>
      </div>
      {rule && verdict !== 'allow' && (
        <div className="mt-2 space-y-1 text-sm sm:pl-19">
          <p>
            <span className="font-semibold">{rule.title}. </span>
            {rule.why}
          </p>
          {rule.undo && (
            <p>
              <span className="font-semibold">Undo: </span>
              {rule.undo}
            </p>
          )}
          {rule.instead && (
            <p>
              <span className="font-semibold">Safer: </span>
              {rule.instead}
            </p>
          )}
        </div>
      )}
    </li>
  )
}
