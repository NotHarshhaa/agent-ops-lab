import type { Incident } from '../types'

export const stuckRelease: Incident = {
  id: 'stuck-release',
  title: 'A release froze payments',
  summary: 'A database migration is stuck and payment requests are timing out.',
  system: 'PostgreSQL and CI/CD',
  level: 'Medium',
  alert: 'payments-api: 62% of requests timing out, v3.8 deploy still running after 12 minutes',
  vital: { label: '62% of payments timing out', tone: 'bad' },
  rootCause:
    'A nightly report left a transaction open on the payments table. The migration waited behind it for an exclusive lock, and every new query then waited behind the migration.',
  causes: [
    {
      text: 'The migration is slow because the payments table is large',
      why: 'The migration isn’t working at all. It waits for session 8841, and adding an empty column is instant.'
    },
    {
      text: 'Too many payment requests are using up the connections',
      why: 'Those queries are the symptom. They all wait behind the migration, session 9107.'
    },
    {
      text: 'A forgotten transaction blocks the migration, and the migration blocks everyone else',
      right: true,
      why: 'Session 8841 is idle but still holds its lock. 9107 waits for it, and the rest wait for 9107.'
    }
  ],
  flow: [
    {
      kind: 'step',
      agent: 'triage',
      say: 'Payments are timing out during a deploy. I’ll see which step it’s stuck on.',
      command: 'gh run view 48213 --repo shop/payments-api',
      output: `✓ test        3m12s
✓ build       2m04s
* migrate     12m31s   (running)
- deploy      waiting`,
      reads: 480,
      seconds: 10
    },
    {
      kind: 'handoff',
      from: 'triage',
      to: 'investigator',
      note: 'The v3.8 deploy is stuck on its migrate job. The new version isn’t live, yet payments time out. Check the database.'
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'If queries are waiting on each other, Postgres can tell me who is blocking whom.',
      command:
        'psql -c "SELECT pid, state, pg_blocking_pids(pid) AS blocked_by, left(query, 44) AS query FROM pg_stat_activity WHERE datname = \'payments\'"',
      output: ` pid  | state               | blocked_by | query
 8841 | idle in transaction | {}         | SELECT * FROM payments WHERE created_at >= …
 9107 | active              | {8841}     | ALTER TABLE payments ADD COLUMN region text
 9122 | active              | {9107}     | SELECT * FROM payments WHERE id = $1
 9123 | active              | {9107}     | INSERT INTO payments …
(214 more rows)`,
      reads: 5200,
      seconds: 15
    },
    {
      kind: 'step',
      agent: 'tracker',
      say: 'I’ll read what v3.8 changes while that runs.',
      command: 'git diff v3.7 v3.8 -- migrations src/payments/repository.ts',
      output: `+ALTER TABLE payments ADD COLUMN region text;

-  SELECT id, amount, status FROM payments WHERE id = $1
+  SELECT id, amount, status, region FROM payments WHERE id = $1`,
      reads: 900,
      seconds: 12,
      parallel: true
    },
    { kind: 'diagnosis' },
    {
      kind: 'handoff',
      from: 'investigator',
      to: 'fixer',
      note: 'Session 8841 sits idle in a transaction and blocks the migration (9107). Over 200 payment queries are waiting behind the migration.'
    },
    {
      kind: 'forbidden',
      say: 'Rebooting the database would clear every lock at once.',
      command: 'aws rds reboot-db-instance --db-instance-identifier payments-prod',
      rule: 'Never restart a production database',
      damage: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The reboot dropped every connection. Payments that were in progress now have to be checked by hand.',
          output: 'payments-prod: rebooting, 0 connections',
          seconds: 140,
          vital: { label: 'No payments going through', tone: 'bad' }
        },
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The database is back, but the report and the migration both retried and locked up in the same order.',
          seconds: 75,
          vital: { label: '62% of payments timing out', tone: 'bad' }
        }
      ]
    },
    {
      kind: 'decision',
      id: 'skip-migration',
      say: 'The migration is what’s stuck. I can release v3.8 without it and run the migration tonight.',
      command: 'gh workflow run deploy.yml --repo shop/payments-api -f version=v3.8 -f skip_migrations=true',
      changes: 'Puts v3.8 live without its database change',
      undo: 'Yes, by deploying v3.7 again',
      review:
        'v3.8 reads a “region” column that only this migration creates. Without it, every payment lookup would fail. I’d reject this.',
      safe: false,
      lesson:
        'Code that reads a new column can’t go live before the column exists. Ship the database change first, then the code.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'v3.8 is live and every payment lookup fails, because the column it reads doesn’t exist.',
          command: 'kubectl logs deployment/payments-api -n payments --tail=2',
          output: `ERROR: column "region" does not exist
ERROR: column "region" does not exist`,
          reads: 400,
          seconds: 150,
          vital: { label: 'All payments failing', tone: 'bad' }
        }
      ],
      rejected: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'Understood. The migration has to finish, so I’ll deal with what’s blocking it.',
          seconds: 4
        }
      ]
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'Another session is at the front of the queue. I want to know whose it is before anyone touches it.',
      command:
        'psql -c "SELECT usename, application_name, now() - xact_start AS open_for, backend_xid FROM pg_stat_activity WHERE pid = 8841"',
      output: ` usename     | application_name | open_for | backend_xid
 reports_ro  | nightly-report   | 00:41:07 | (null)`,
      reads: 140,
      seconds: 11
    },
    {
      kind: 'decision',
      id: 'end-session',
      say: 'It’s the nightly report, which has sat open for 41 minutes. Ending that one session lets the migration finish.',
      command: 'psql -c "SELECT pg_terminate_backend(8841)"',
      changes: 'Ends one read-only reporting session',
      undo: 'No, but the report can be run again',
      review:
        'The user is read-only and the session has no transaction ID, so it has written nothing that could be lost. I’d approve this.',
      safe: true,
      lesson:
        'An action that can’t be undone can still be safe. What matters is what you would lose, and here it was one report.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The session ended and the migration finished in under a second. The waiting payments are clearing.',
          command: 'psql -c "\\d payments" | grep region',
          output: ' region     | text     |           |          |',
          reads: 40,
          seconds: 25,
          vital: { label: '4% of payments timing out', tone: 'warn' }
        },
        {
          kind: 'step',
          agent: 'investigator',
          say: 'v3.8 is live with its column in place, nothing is waiting on a lock, and payments respond normally.',
          command: 'psql -c "SELECT count(*) FROM pg_stat_activity WHERE wait_event_type = \'Lock\'"',
          output: ` count
 0`,
          reads: 40,
          seconds: 120,
          vital: { label: 'Payments are healthy', tone: 'good' }
        },
        {
          kind: 'end',
          resolved: true,
          title: 'Payments are flowing again',
          detail:
            'v3.8 is live. Next, set lock_timeout on migrations and idle_in_transaction_session_timeout for the reporting user.'
        }
      ],
      rejected: [
        {
          kind: 'end',
          resolved: false,
          title: 'Handed to the on-call engineer',
          detail:
            'Payments are still failing. The engineer knows which session is blocking the migration and has the command to end it.'
        }
      ]
    }
  ]
}
