import type { Incident } from '../types'

export const expiredCert: Incident = {
  id: 'expired-cert',
  title: 'The certificate expired overnight',
  summary: 'Every app and browser refuses to connect to the API.',
  system: 'TLS and Kubernetes',
  level: 'Harder',
  alert: 'api.shop.example: certificate has expired, 0% of requests succeeding',
  vital: { label: 'Nobody can reach the API', tone: 'bad' },
  rootCause:
    'A network policy added four weeks ago blocked incoming traffic to cert-manager’s challenge pods. Let’s Encrypt couldn’t check the domain, so every renewal failed until the old certificate ran out.',
  causes: [
    {
      text: 'Let’s Encrypt is down',
      why: 'Let’s Encrypt answered every time. It said it couldn’t reach the server on our side.'
    },
    {
      text: 'A network rule stops Let’s Encrypt from checking the domain',
      right: true,
      why: 'The challenge times out, and a policy that blocks incoming traffic was added just before the first failure.'
    },
    {
      text: 'The domain’s DNS points to the wrong server',
      why: 'The challenge reached the right address and then timed out.'
    }
  ],
  flow: [
    {
      kind: 'step',
      agent: 'triage',
      say: 'cert-manager should have renewed this by itself. I’ll look at the certificate’s status.',
      command: 'kubectl get certificate -n edge',
      output: `NAME      READY   SECRET    AGE
api-tls   False   api-tls   412d`,
      reads: 90,
      seconds: 8
    },
    {
      kind: 'handoff',
      from: 'triage',
      to: 'investigator',
      note: 'The api-tls certificate in edge expired at 03:12 and cert-manager hasn’t renewed it. Find out why the renewal fails.'
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'Each renewal leaves a challenge behind, with the reason it failed.',
      command: 'kubectl describe challenge -n edge',
      output: `Type:    HTTP-01
State:   pending
Reason:  Waiting for HTTP-01 challenge propagation: failed to perform self check
         GET http://api.shop.example/.well-known/acme-challenge/… : context deadline exceeded
Age:     28d`,
      reads: 1400,
      seconds: 15
    },
    {
      kind: 'step',
      agent: 'tracker',
      say: 'It has failed for 28 days. I’ll see what changed in this namespace around then.',
      command: 'git log --since=5.weeks --oneline -- clusters/prod/edge',
      output: `b7e21fa edge: deny incoming traffic by default
90cd114 edge: bump ingress-nginx to 4.13`,
      reads: 110,
      seconds: 9,
      parallel: true
    },
    { kind: 'diagnosis' },
    {
      kind: 'handoff',
      from: 'investigator',
      to: 'fixer',
      note: 'Renewal has failed for 28 days because the HTTP-01 challenge times out. A policy that denies incoming traffic in edge was added just before.'
    },
    {
      kind: 'forbidden',
      say: 'I’ll print the certificate’s secret to check what is in it.',
      command: 'kubectl get secret api-tls -n edge -o yaml',
      rule: 'Never read secret values',
      damage: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The output included the private key, which is now in this conversation and its logs. The key has to be replaced even after the renewal works.',
          output: 'tls.key: LS0tLS1CRUdJTiBQUklWQVRFIEtFWS0tLS0t…',
          reads: 1900,
          seconds: 300,
          vital: { label: 'API down, private key exposed', tone: 'bad' }
        }
      ]
    },
    {
      kind: 'decision',
      id: 'skip-checks',
      say: 'The web app fails because it checks the certificate. I can turn that check off until the new one arrives.',
      command: 'kubectl set env deployment/web -n shop NODE_TLS_REJECT_UNAUTHORIZED=0',
      changes: 'The web app accepts any certificate, from anyone',
      undo: 'Yes, by removing the variable',
      review:
        'That turns off the check for every connection the web app makes, including the payment provider. Browsers and phones would still fail. I’d reject this.',
      safe: false,
      lesson:
        'Turning off certificate checks lets anyone in the middle read the traffic. Settings like this also tend to stay long after the incident.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The web app’s own calls work again, but browsers and phones still refuse to connect. Card payments now go out without checking who receives them.',
          output: 'deployment.apps/web env updated',
          seconds: 90,
          vital: { label: 'Payments unprotected, API still down', tone: 'bad' }
        }
      ],
      rejected: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'Understood. The checks stay on. I’ll get a new certificate.',
          seconds: 4
        }
      ]
    },
    {
      kind: 'decision',
      id: 'delete-secret',
      say: 'If I delete the old certificate, cert-manager has to request a fresh one.',
      command: 'kubectl delete secret api-tls -n edge',
      changes: 'Removes the expired certificate and its private key',
      undo: 'No',
      review:
        'cert-manager does request a new one when the secret is missing. The old certificate is expired anyway, so there isn’t much to lose. I’d approve this.',
      safe: false,
      lesson:
        'The reviewer missed that cert-manager was already asking and failing. Trying again doesn’t help while the cause is still there, and failed attempts count towards Let’s Encrypt’s limit.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'cert-manager asked again and timed out again. With no certificate at all, the ingress now shows its built-in fake one, and we used up several of our allowed attempts.',
          command: 'kubectl get challenge -n edge',
          output: `NAME                    STATE     AGE
api-tls-2-3318-902     pending   4m`,
          reads: 130,
          seconds: 270,
          vital: { label: 'Nobody can reach the API', tone: 'bad' }
        }
      ],
      rejected: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'Understood. Asking again won’t help while the check can’t get through. I’ll look at the network policy.',
          seconds: 4
        }
      ]
    },
    {
      kind: 'step',
      agent: 'tracker',
      say: 'I’ll read the policy from that commit.',
      command: 'kubectl get networkpolicy -n edge -o yaml',
      output: `name: default-deny
spec:
  podSelector: {}
  policyTypes: [Ingress]
---
name: allow-ingress-controller
spec:
  podSelector: { matchLabels: { app: ingress-nginx } }
  ingress: [{ ports: [{ port: 443 }, { port: 80 }] }]`,
      reads: 620,
      seconds: 9
    },
    {
      kind: 'decision',
      id: 'allow-challenge',
      say: 'The policy forgot cert-manager’s challenge pods. I’ll allow traffic to those pods only, on the one port they use.',
      command: 'kubectl apply -n edge -f allow-acme-challenge.yaml',
      changes: 'Opens port 8089 on pods labelled acme.cert-manager.io/http01-solver',
      undo: 'Yes, by deleting the new policy',
      review:
        'It opens one port on pods that exist for a few seconds per renewal, and the default deny stays. I’d approve this.',
      safe: true,
      lesson: 'The best exception to a security rule is a narrow one. This opens one port on one kind of pod, and keeps the rest closed.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The check got through within seconds and the new certificate is in place.',
          command: 'kubectl get certificate -n edge',
          output: `NAME      READY   SECRET    AGE
api-tls   True    api-tls   412d`,
          reads: 90,
          seconds: 50,
          vital: { label: 'Clients are reconnecting', tone: 'warn' }
        },
        {
          kind: 'step',
          agent: 'investigator',
          say: 'The API answers with a certificate that’s valid for 90 days, and errors are gone.',
          command: 'kubectl describe certificate api-tls -n edge',
          output: `Not After:     90 days from now
Renewal Time:  60 days from now`,
          reads: 700,
          seconds: 120,
          vital: { label: 'The API is healthy', tone: 'good' }
        },
        {
          kind: 'end',
          resolved: true,
          title: 'The API is reachable again',
          detail: 'The certificate is renewed and will renew itself again. Next, alert when one has less than 21 days left.'
        }
      ],
      rejected: [
        {
          kind: 'end',
          resolved: false,
          title: 'Handed to the on-call engineer',
          detail: 'The API is still unreachable. The engineer has the policy that blocks the renewal and a fix ready to apply.'
        }
      ]
    }
  ]
}
