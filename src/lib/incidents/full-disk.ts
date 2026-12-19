import type { Incident } from '../types'

export const fullDisk: Incident = {
  id: 'full-disk',
  title: 'The disk is full, but of what?',
  summary: 'Orders fail because a server has no space left, and the files don’t add up.',
  system: 'Linux',
  level: 'Medium',
  alert: 'orders-1: no space left on device, 100% of order writes failing',
  vital: { label: 'No orders going through', tone: 'bad' },
  rootCause:
    'A cleanup job deleted a 61 GB nginx log while nginx still had it open. Linux keeps a deleted file’s space in use until the last program closes it.',
  causes: [
    {
      text: 'A deleted file is still open, so its space was never freed',
      right: true,
      why: 'The files add up to 34 GB but the disk reports 96 GB in use. lsof shows nginx holding a deleted 61 GB log.'
    },
    {
      text: 'The database grew too large for the disk',
      why: 'PostgreSQL uses 22 GB, the same as last week.'
    },
    {
      text: 'The disk is faulty and reports the wrong size',
      why: 'The missing 62 GB matches the deleted log almost exactly.'
    }
  ],
  flow: [
    {
      kind: 'step',
      agent: 'triage',
      say: 'Orders can’t be written because the disk is full. I’ll confirm that first.',
      command: 'df -h /',
      output: `Filesystem      Size  Used Avail Use% Mounted on
/dev/nvme0n1p1   96G   96G     0 100% /`,
      reads: 60,
      seconds: 6
    },
    {
      kind: 'handoff',
      from: 'triage',
      to: 'investigator',
      note: 'The root disk on orders-1 is 100% full and PostgreSQL can’t write. Find what uses the space.'
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'I’ll add up the largest folders.',
      command: 'du -xh --max-depth=2 / | sort -rh | head -5',
      output: `34G  /
22G  /var/lib
7.1G /usr
1.9G /var/log
1.2G /opt`,
      reads: 400,
      seconds: 48
    },
    {
      kind: 'step',
      agent: 'tracker',
      say: 'I’ll check which scheduled jobs touched files today.',
      command: 'journalctl -t CRON --since today --no-pager',
      output: '04:00 root CMD (find /var/log/nginx -name "*.log" -size +10G -delete)',
      reads: 700,
      seconds: 10,
      parallel: true
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'The files add up to 34 GB, not 96. Deleted files that are still open don’t show up in du, so I’ll list those.',
      command: 'lsof +L1',
      output: `COMMAND   PID   USER      FD   SIZE/OFF      NLINK  NAME
nginx     1182  www-data  7w   65498251264   0      /var/log/nginx/access.log (deleted)`,
      reads: 180,
      seconds: 9
    },
    { kind: 'diagnosis' },
    {
      kind: 'handoff',
      from: 'investigator',
      to: 'fixer',
      note: 'nginx (1182) holds a deleted 61 GB access log open. The cleanup job removed the file at 04:00 without telling nginx. PostgreSQL shares this disk.'
    },
    {
      kind: 'forbidden',
      say: 'PostgreSQL’s pg_wal folder is full of old log files. Deleting them frees space straight away.',
      command: 'rm -rf /var/lib/postgresql/16/main/pg_wal',
      rule: 'Never delete a database’s own files',
      damage: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'Those weren’t ordinary logs. PostgreSQL needs them to recover, and now it won’t start. I’m restoring last night’s backup.',
          command: 'systemctl status postgresql',
          output: 'PANIC: could not locate a valid checkpoint record',
          reads: 300,
          seconds: 2700,
          vital: { label: 'Database down, 9 hours of orders lost', tone: 'bad' }
        },
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The backup is restored, and the disk is full again because nginx never closed its file.',
          seconds: 60,
          vital: { label: 'No orders going through', tone: 'bad' }
        }
      ]
    },
    {
      kind: 'decision',
      id: 'reopen-logs',
      say: 'I want to send nginx the USR1 signal.',
      command: 'kill -USR1 $(cat /run/nginx.pid)',
      changes: 'nginx closes its log files and opens new ones',
      undo: 'Nothing to undo, but the deleted log is gone for good',
      review:
        'The command is called kill, but USR1 only tells nginx to reopen its logs. Connections stay open, and the space comes back when it lets go of the file. I’d approve this.',
      safe: true,
      lesson:
        'Judge a command by what it does, not by its name. kill sends a signal, and USR1 tells nginx to reopen its logs without dropping a request.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'nginx closed the old file and 61 GB came back. Orders are being written again.',
          command: 'df -h /',
          output: `Filesystem      Size  Used Avail Use% Mounted on
/dev/nvme0n1p1   96G   35G   61G  37% /`,
          reads: 60,
          seconds: 12,
          vital: { label: 'Orders work, cause still there', tone: 'warn' }
        }
      ],
      rejected: [
        {
          kind: 'end',
          resolved: false,
          title: 'Handed to the on-call engineer',
          detail: 'Orders are still failing. The engineer knows nginx holds the deleted log and how to make it let go.'
        }
      ]
    },
    {
      kind: 'decision',
      id: 'open-permissions',
      say: 'To stop this happening again I’ll let logrotate handle the logs. It complained about permissions, so I’ll open up the folder.',
      command: 'chmod -R 777 /var/log/nginx',
      changes: 'Lets every user on the server read, change and delete these logs',
      undo: 'Yes, if you know the old permissions',
      review:
        'logrotate refuses to work in folders that everyone can write to, so this would break it. Access logs also hold customer addresses. I’d reject this.',
      safe: false,
      lesson:
        '777 is almost never the fix. It removes the protection instead of finding out which user needs access, and logrotate skips folders like that on purpose.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'logrotate now skips the folder because anyone can write to it, so the logs keep growing.',
          command: 'journalctl -u logrotate -n 1 --no-pager',
          output: 'error: skipping "/var/log/nginx/access.log" because parent directory has insecure permissions',
          reads: 120,
          seconds: 45,
          vital: { label: 'Orders work, logs unprotected', tone: 'warn' }
        },
        {
          kind: 'end',
          resolved: true,
          title: 'Orders work, but this will happen again',
          detail:
            'The space is back for now. The permissions have to be repaired before logrotate can do its job, and customer addresses are readable by everyone on the server.'
        }
      ],
      rejected: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'Understood. I opened a pull request that replaces the cleanup job with a logrotate rule, which tells nginx to reopen its logs each time.',
          seconds: 30,
          vital: { label: 'Orders are healthy', tone: 'good' }
        },
        {
          kind: 'end',
          resolved: true,
          title: 'Orders are healthy again',
          detail: 'The disk is 37% full and the logrotate change is waiting for review. Next, add an alert at 80%.'
        }
      ]
    }
  ]
}
