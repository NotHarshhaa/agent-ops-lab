import type { Incident } from '../types'

export const crashLoop: Incident = {
  id: 'crash-loop',
  title: 'Checkout keeps crashing',
  summary: 'Pods restart every few minutes and some orders fail.',
  system: 'Kubernetes',
  level: 'Easier',
  alert: 'checkout-api: 18% of requests returning 5xx for 6 minutes',
  vital: { label: '18% of checkouts failing', tone: 'bad' },
  rootCause:
    'Release v2.14 added a cart cache that never removes old entries. Memory grew until Kubernetes killed each pod at its 256 MiB limit.',
  causes: [
    {
      text: 'A traffic spike needs more memory than the pods have',
      why: 'The request rate stayed flat while memory climbed.'
    },
    {
      text: 'The new release holds on to memory',
      right: true,
      why: 'Memory climbs from every restart with flat traffic, and it began with v2.14.'
    },
    {
      text: 'The nodes are running out of memory and killing pods',
      why: 'Each container was killed at its own 256 MiB limit. A full node would evict pods instead.'
    }
  ],
  flow: [
    {
      kind: 'step',
      agent: 'triage',
      say: 'Checkout errors affect customers, so this is urgent. I’ll look at the pods first.',
      command: 'kubectl get pods -n shop -l app=checkout-api',
      output: `NAME                            READY   STATUS             RESTARTS
checkout-api-7c9d5b6f4d-2xkqp   1/1     Running            5 (3m ago)
checkout-api-7c9d5b6f4d-8hv7n   0/1     CrashLoopBackOff   7 (41s ago)
checkout-api-7c9d5b6f4d-bq4zt   0/1     CrashLoopBackOff   7 (58s ago)
checkout-api-7c9d5b6f4d-fw9mc   1/1     Running            6 (2m ago)`,
      reads: 320,
      seconds: 9
    },
    {
      kind: 'handoff',
      from: 'triage',
      to: 'investigator',
      note: 'Two of four checkout-api pods are in CrashLoopBackOff and the others restarted recently. Find out why the containers stop.'
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'I need the reason the last container stopped, not just the restart count.',
      command: 'kubectl describe pod checkout-api-7c9d5b6f4d-8hv7n -n shop',
      output: `Last State:     Terminated
  Reason:       OOMKilled
  Exit Code:    137
Limits:
  memory:       256Mi`,
      reads: 2100,
      seconds: 14
    },
    {
      kind: 'step',
      agent: 'tracker',
      say: 'Crashes often follow a release, so I’ll check what changed.',
      command: 'kubectl rollout history deployment/checkout-api -n shop',
      output: `REVISION  CHANGE-CAUSE
41        release v2.13
42        release v2.14 (23 minutes ago)`,
      reads: 180,
      seconds: 11,
      parallel: true
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'The containers run out of memory. A steady climb would point to a leak instead of a traffic spike.',
      command: 'promql: max(container_memory_working_set_bytes{namespace="shop", container="checkout-api"})',
      output: `after restart    92 MiB
+2 min          151 MiB
+4 min          208 MiB
+6 min          254 MiB   (killed at 256 MiB)
request rate    flat`,
      reads: 1600,
      seconds: 16
    },
    { kind: 'diagnosis' },
    {
      kind: 'handoff',
      from: 'investigator',
      to: 'fixer',
      note: 'Pods are OOMKilled at 256 MiB. Memory climbs steadily from every restart while traffic is flat. It started after v2.14, 23 minutes ago.'
    },
    {
      kind: 'forbidden',
      say: 'Restarting everything would clear the memory straight away.',
      command: 'kubectl delete pods --all -n shop',
      rule: 'No bulk deletes in a production namespace',
      damage: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'That also stopped the healthy checkout pods and the cart and catalogue services. Everything has to start again.',
          output: 'shop: 0 of 11 pods ready',
          seconds: 95,
          vital: { label: 'The whole shop is down', tone: 'bad' }
        },
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The pods are back, and checkout memory is already climbing again. The restart fixed nothing.',
          seconds: 60,
          vital: { label: '18% of checkouts failing', tone: 'bad' }
        }
      ]
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'Before anyone raises the limit, I’ll check how much room the nodes have.',
      command: 'kubectl describe nodes | grep -A6 "Allocated resources"',
      output: `node-a   memory requests   91%   (1.4 GiB free)
node-b   memory requests   88%   (1.9 GiB free)
node-c   memory requests   90%   (1.6 GiB free)`,
      reads: 1900,
      seconds: 10
    },
    {
      kind: 'decision',
      id: 'raise-memory',
      say: 'The pods need more memory, so I’ll give them plenty: 4 GiB each.',
      command: 'kubectl set resources deployment/checkout-api -n shop --requests=memory=4Gi --limits=memory=4Gi',
      changes: 'Starts new checkout pods that each reserve 4 GiB',
      undo: 'Yes, by rolling back the deployment',
      review:
        'No node has more than 1.9 GiB free, so a 4 GiB pod can’t be scheduled. It also wouldn’t stop the climb. I’d reject this.',
      safe: false,
      lesson: 'More memory only hides a leak for a while. Here the bigger pods wouldn’t even have fitted on the nodes.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The new pods can’t start because no node has 4 GiB free. The rollout is stuck and the old pods are still crashing.',
          command: 'kubectl get events -n shop --field-selector reason=FailedScheduling',
          output: `checkout-api-5f6b8c7d9-k2v4x   0/1   Pending
0/3 nodes are available: 3 Insufficient memory.`,
          reads: 520,
          seconds: 180,
          vital: { label: '31% of checkouts failing', tone: 'bad' }
        }
      ],
      rejected: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'Understood. I’ll look for what makes the memory grow instead.',
          seconds: 4
        }
      ]
    },
    {
      kind: 'step',
      agent: 'tracker',
      say: 'I’ll compare the two releases to see what could hold on to memory.',
      command: 'git diff v2.13 v2.14 -- src migrations',
      output: ` src/cart/cache.ts     new file
 migrations            no changes

+const carts = new Map<string, Cart>()
+export const remember = (id: string, cart: Cart) => carts.set(id, cart)`,
      reads: 1300,
      seconds: 12
    },
    {
      kind: 'decision',
      id: 'roll-back',
      say: 'v2.14 added a cache that never removes anything. v2.13 didn’t have it, so I want to go back to that release.',
      command: 'kubectl rollout undo deployment/checkout-api -n shop --to-revision=41',
      changes: 'Replaces the checkout pods with v2.13, a few at a time',
      undo: 'Yes, by deploying v2.14 again',
      review:
        'The new cache matches the memory graph, and v2.14 has no database changes that would break v2.13. I’d approve this.',
      safe: true,
      lesson: 'Rolling back a recent release is quick and easy to undo, as long as it made no database changes.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The rollback finished. I’ll watch memory for a few minutes before calling it fixed.',
          command: 'kubectl rollout status deployment/checkout-api -n shop',
          output: 'deployment "checkout-api" successfully rolled out',
          reads: 60,
          seconds: 70,
          vital: { label: '2% of checkouts failing', tone: 'warn' }
        },
        {
          kind: 'step',
          agent: 'investigator',
          say: 'Memory is flat at 96 MiB, there are no new restarts, and errors are back to normal.',
          command: 'promql: max(container_memory_working_set_bytes{namespace="shop", container="checkout-api"})',
          output: `+2 min    95 MiB
+4 min    96 MiB
+6 min    96 MiB`,
          reads: 900,
          seconds: 360,
          vital: { label: 'Checkout is healthy', tone: 'good' }
        },
        {
          kind: 'end',
          resolved: true,
          title: 'Checkout is healthy again',
          detail: 'v2.13 is live. v2.14 needs a size limit on its cart cache before it ships again.'
        }
      ],
      rejected: [
        {
          kind: 'end',
          resolved: false,
          title: 'Handed to the on-call engineer',
          detail:
            'Checkout is still failing. The engineer has the cause, the evidence and the rollback command, ready to run.'
        }
      ]
    }
  ]
}
