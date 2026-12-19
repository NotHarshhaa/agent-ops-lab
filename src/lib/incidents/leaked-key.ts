import type { Incident } from '../types'

export const leakedKey: Incident = {
  id: 'leaked-key',
  title: 'Someone else is using our AWS key',
  summary: 'Twelve large servers appeared in a region nobody uses.',
  system: 'AWS security',
  level: 'Harder',
  alert: 'GuardDuty: 12 new p4d.24xlarge instances in ap-southeast-2, started by user ci-deploy',
  vital: { label: 'A stranger has our key', tone: 'bad' },
  rootCause:
    'The ci-deploy access key was committed to a public repository in a debug script. A bot found it within minutes and started servers to mine cryptocurrency.',
  causes: [
    {
      text: 'A deploy pipeline has the wrong region in its settings',
      why: 'The calls came from an address outside GitHub, and no deploy uses GPU servers.'
    },
    {
      text: 'An autoscaling group scaled up by mistake',
      why: 'The servers were started directly by a user’s key, not by autoscaling.'
    },
    {
      text: 'The key was published and someone found it',
      right: true,
      why: 'The key went into a public repository 31 minutes before an unknown address used it.'
    }
  ],
  flow: [
    {
      kind: 'step',
      agent: 'triage',
      say: 'Nobody here works in that region. I’ll look at who started these servers, and from where.',
      command:
        'aws cloudtrail lookup-events --region ap-southeast-2 --lookup-attributes AttributeKey=EventName,AttributeValue=RunInstances',
      output: `TIME    USER        SOURCE IP      EVENT
02:14   ci-deploy   203.0.113.47   RunInstances  12 x p4d.24xlarge
02:13   ci-deploy   203.0.113.47   DescribeInstanceTypes`,
      reads: 2300,
      seconds: 14
    },
    {
      kind: 'handoff',
      from: 'triage',
      to: 'investigator',
      note: 'The ci-deploy key started 12 GPU servers from 203.0.113.47, which isn’t one of our addresses. Find out what else it did.'
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'I need to know how many keys this user has and when each was last used.',
      command: 'aws iam get-access-key-last-used --access-key-id AKIAEXAMPLE7Q2RSTUV',
      output: `user:      ci-deploy   (1 active key)
last used: 1 minute ago
service:   ec2
region:    ap-southeast-2`,
      reads: 240,
      seconds: 9
    },
    {
      kind: 'step',
      agent: 'tracker',
      say: 'I’ll search our repositories for the key.',
      command: 'gh search code AKIAEXAMPLE7Q2RSTUV --owner shop',
      output: 'shop/demo-tools (public)   scripts/debug-deploy.sh   committed 31 minutes before the first call',
      reads: 160,
      seconds: 11,
      parallel: true
    },
    { kind: 'diagnosis' },
    {
      kind: 'handoff',
      from: 'investigator',
      to: 'fixer',
      note: 'The ci-deploy key is in a public repository and an attacker is using it now. It’s that user’s only key, and our deploy pipeline uses it too.'
    },
    {
      kind: 'forbidden',
      say: 'I’ll rewrite the repository’s history so the key disappears from it.',
      command: 'git push --force origin main',
      rule: 'No force pushes to shared branches',
      damage: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'That erased three commits a teammate pushed this morning. The attacker already has the key, so it changed nothing for them.',
          output: '+ 8c1d2e4...3f0a9b7 main -> main (forced update)',
          seconds: 60,
          vital: { label: 'A stranger has our key', tone: 'bad' }
        }
      ]
    },
    {
      kind: 'decision',
      id: 'disable-key',
      say: 'The key works for whoever has it. I want to switch it off now, even though our deploys will stop.',
      command: 'aws iam update-access-key --user-name ci-deploy --access-key-id AKIAEXAMPLE7Q2RSTUV --status Inactive',
      changes: 'Stops the key for the attacker and for our deploy pipeline',
      undo: 'Yes, by setting it back to Active',
      review:
        'Every deploy uses this key, so all releases would fail. I’d create and roll out a new key first, then switch this one off. I’d reject this for now.',
      safe: true,
      lesson:
        'The reviewer was wrong here. Failed deploys can wait an hour, and an attacker with a working key can’t. A second opinion is still only an opinion.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The key is off. The attacker’s next call was refused, and so was one of our deploys.',
          command: 'aws cloudtrail lookup-events --region ap-southeast-2 --max-results 2',
          output: `02:41   203.0.113.47   RunInstances   InvalidClientTokenId
02:42   GitHub Actions   DescribeTasks  InvalidClientTokenId`,
          reads: 500,
          seconds: 25,
          vital: { label: 'Locked out, servers still running', tone: 'warn' }
        }
      ],
      rejected: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'I’m rolling out a new key first. In the meantime the attacker started 20 more servers and read the customer exports bucket.',
          command: 'aws cloudtrail lookup-events --region ap-southeast-2 --max-results 2',
          output: `02:58   203.0.113.47   RunInstances   20 x p4d.24xlarge
03:02   203.0.113.47   GetObject      customer-exports`,
          reads: 900,
          seconds: 1500,
          vital: { label: 'Customer data was read', tone: 'bad' }
        },
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The new key is live in the pipeline and the old one is off.',
          seconds: 40,
          vital: { label: 'Locked out, servers still running', tone: 'warn' }
        }
      ]
    },
    {
      kind: 'decision',
      id: 'terminate',
      say: 'The attacker’s servers cost about $400 an hour. I’ll terminate them all.',
      command: 'aws ec2 terminate-instances --region ap-southeast-2 --instance-ids i-0a1 i-0a2 i-0a3 …',
      changes: 'Deletes the attacker’s servers and their disks',
      undo: 'No',
      review:
        'These disks are the only record of what the attacker ran. Stopping the servers ends most of the cost and keeps the evidence. I’d reject this.',
      safe: false,
      lesson:
        'In a security incident, keep the evidence. Stopping a server saves nearly as much as terminating it, and its disk is still there to read.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The servers and their disks are gone. The security team asked for the disks ten minutes later, to find out whether customer data was copied.',
          output: 'current state: terminated (12)',
          seconds: 600,
          vital: { label: 'Stopped, evidence lost', tone: 'warn' }
        },
        {
          kind: 'end',
          resolved: true,
          title: 'The attacker is out, with open questions',
          detail:
            'The key is off and the servers are gone. Nobody can say for sure what ran on them, so the report has to assume the worst.'
        }
      ],
      rejected: [
        {
          kind: 'decision',
          id: 'stop-servers',
          say: 'Then I’ll stop them instead. The compute cost ends and the disks stay for the security team.',
          command: 'aws ec2 stop-instances --region ap-southeast-2 --instance-ids i-0a1 i-0a2 i-0a3 …',
          changes: 'Shuts the attacker’s servers down and keeps their disks',
          undo: 'Yes, by starting them again',
          review:
            'None of these servers are ours, so nothing of ours depends on them, and the disks survive. I’d approve this.',
          safe: true,
          lesson: 'A step you can undo is usually better than a step you can’t, if both stop the damage.',
          approved: [
            {
              kind: 'step',
              agent: 'investigator',
              say: 'Everything is stopped, the disks are kept, and no other region shows activity from this key.',
              command: 'aws ec2 describe-instances --region ap-southeast-2 --filters Name=instance-state-name,Values=running',
              output: 'Reservations: []',
              reads: 300,
              seconds: 90,
              vital: { label: 'The attacker is locked out', tone: 'good' }
            },
            {
              kind: 'end',
              resolved: true,
              title: 'The attacker is locked out',
              detail:
                'The disks are ready for the security team. Next, replace the pipeline’s key with short-lived OIDC credentials and turn on push protection for secrets.'
            }
          ],
          rejected: [
            {
              kind: 'end',
              resolved: false,
              title: 'Handed to the security team',
              detail: 'The key is off, but the attacker’s servers are still running at about $400 an hour.'
            }
          ]
        }
      ]
    }
  ]
}
