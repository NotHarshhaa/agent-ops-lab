'use client'

import { useId, useMemo, useState } from 'react'
import Link from 'next/link'
import { IconButton } from '@/components/m3/button'
import { Chip } from '@/components/m3/chip'
import { Icon } from '@/components/m3/icon'
import { SplitButton } from '@/components/m3/menu'
import { copyText, downloadText } from '@/components/m3/snackbar'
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
  const { title, detail, icon, tone, mark } = VERDICTS[verdict]

  return (
    <div className="mt-3 grid gap-3 lg:grid-cols-2 lg:items-start">
      <div className="flex min-w-0 flex-col rounded-2xl bg-surface-container-low p-4 sm:p-6">
        <div className="field">
          <label htmlFor={id}>Paste a command, script or SQL</label>
          <textarea
            id={id}
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={9}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="scroll-thin mt-1 resize-y pr-12 font-mono leading-relaxed sm:text-sm"
          />
          {text && (
            <span className="absolute top-1 right-1">
              <IconButton icon="close" label="Clear" tip="end" onClick={() => setText('')} />
            </span>
          )}
        </div>
        <div role="group" aria-label="Examples" className="mt-4 flex flex-wrap gap-2">
          {EXAMPLES.map(({ label, code }) => (
            <Chip key={label} selected={text === code} onClick={() => setText(code)}>
              {label}
            </Chip>
          ))}
        </div>
        <div className="type-body-md mt-4 flex items-start gap-2 text-on-surface-variant">
          <Icon name="lock" className="size-5" />
          <p>
            Nothing is run, and what you paste never leaves this page.
            {Object.keys(changes).length > 0 && (
              <>
                {' '}
                This uses{' '}
                <Link href="/guardrails" className="font-medium text-primary underline underline-offset-2">
                  your own rules
                </Link>
                .
              </>
            )}
          </p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        {parts.length === 0 ? (
          <p className="grid min-h-40 grow place-items-center rounded-2xl bg-surface-container-low p-6 text-center text-on-surface-variant">
            Paste something to see what it would do.
          </p>
        ) : (
          <>
            <div role="status" className={cn('flex items-center gap-5 rounded-2xl p-5 transition-colors sm:p-6', tone)}>
              <span
                key={verdict}
                className={cn(
                  'grid size-16 shrink-0 place-items-center motion-safe:animate-[pop_500ms_cubic-bezier(0.38,1.21,0.22,1)]',
                  mark
                )}
              >
                <Icon name={icon} className="size-8" />
              </span>
              <div className="min-w-0">
                <p className="type-headline-sm">{title}</p>
                <p className="mt-1">{detail}</p>
              </div>
            </div>
            <ol aria-label="Each command" className="list">
              {parts.map((part, i) => (
                <PartRow key={i} part={part} />
              ))}
            </ol>
            <SplitButton
              label="Copy as a review comment"
              icon="content_copy"
              onClick={() => copyText(report(parts))}
              items={[
                {
                  label: 'Download as Markdown',
                  icon: 'download',
                  onSelect: () => downloadText(report(parts), 'command-review.md')
                }
              ]}
              className="self-start"
            />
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
        <span className={cn('type-label-md w-16 shrink-0 rounded-full py-1 text-center', tone)}>{label}</span>
        <p className="min-w-0 pt-0.5 font-mono text-sm wrap-anywhere">{text}</p>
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
