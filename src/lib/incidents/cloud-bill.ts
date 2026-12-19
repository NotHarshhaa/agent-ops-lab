import type { Incident } from '../types'

export const cloudBill: Incident = {
  id: 'cloud-bill',
  title: 'The cloud bill jumped',
  summary: 'Daily AWS spend went from $410 to $1,960 and nobody knows why.',
  system: 'AWS networking',
  level: 'Medium',
  alert: 'Cost anomaly: daily spend is $1,960, expected about $410',
  vital: { label: 'Spending $1,960 a day', tone: 'bad' },
  rootCause:
    'A Terraform change removed the private route table from the S3 gateway endpoint. Traffic to S3, which had been free, went through the NAT gateway at $0.045 per GB.',
  causes: [
    {
      text: 'A network change sent S3 traffic through the NAT gateway',
      right: true,
      why: 'The traffic goes to S3, which is free through its own endpoint, and the route tables changed the same day.'
    },
    {
      text: 'The search job started copying far more data',
      why: 'Nothing about the job changed on Dec 15. What changed was the network.'
    },
    {
      text: 'AWS raised its NAT gateway price',
      why: 'The bill rose because of the number of bytes, not the price of each one.'
    }
  ],
  flow: [
    {
      kind: 'step',
      agent: 'triage',
      say: 'Nothing is down, but this would add about $46,000 a month. I’ll break the cost down by usage type.',
      command:
        'aws ce get-cost-and-usage --granularity DAILY --metrics UnblendedCost --group-by Type=DIMENSION,Key=USAGE_TYPE --time-period Start=2026-12-14,End=2026-12-17',
      output: `                   Dec 14   Dec 15   Dec 16
NatGateway-Bytes     $12     $790   $1,562
BoxUsage            $268     $266     $267
everything else     $130     $132     $131`,
      reads: 2400,
      seconds: 12
    },
    {
      kind: 'handoff',
      from: 'triage',
      to: 'investigator',
      note: 'NAT gateway data processing went from $12 to $1,562 a day, starting on Dec 15. Everything else is flat. Find what sends the traffic.'
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'About 35 TB a day is going through the NAT gateway. Flow logs will show where it comes from.',
      command:
        'aws logs start-query --log-group-name vpc-flow-logs --query-string "stats sum(bytes) as total by srcAddr, dstAddr | sort total desc | limit 3" …',
      output: `10.0.42.17   S3   11.8 TB   node: ml-pool-1
10.0.42.31   S3   11.6 TB   node: ml-pool-2
10.0.42.58   S3   11.2 TB   node: ml-pool-3`,
      reads: 3100,
      seconds: 38
    },
    {
      kind: 'step',
      agent: 'tracker',
      say: 'I’ll look for network changes on Dec 15.',
      command: 'git log --since=2026-12-14 --until=2026-12-16 --oneline -- terraform/network',
      output: 'a41f9c2 network: tidy up route tables',
      reads: 60,
      seconds: 9,
      parallel: true
    },
    {
      kind: 'handoff',
      from: 'investigator',
      to: 'fixer',
      note: 'Three ML nodes exchange about 35 TB a day with S3 through the NAT gateway. A network change called “tidy up route tables” went in on the same day.'
    },
    {
      kind: 'forbidden',
      say: 'The NAT gateway is where the money goes, so I’ll remove it.',
      command: 'aws ec2 delete-nat-gateway --nat-gateway-id nat-0a1b2c3d4e5f67890',
      rule: 'Never delete shared network resources',
      damage: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'Every private subnet lost internet access. Card payments, email and image pulls are all failing.',
          output: 'nat-0a1b2c3d4e5f67890: deleting',
          seconds: 120,
          vital: { label: 'Outside services unreachable', tone: 'bad' }
        },
        {
          kind: 'step',
          agent: 'fixer',
          say: 'I created a new NAT gateway with the old IP address and put the routes back. Services are up, and so is the cost.',
          command:
            'aws ec2 create-nat-gateway --subnet-id subnet-0f1e2d3c4b5a69788 --allocation-id eipalloc-0c9d8e7f6a5b41234',
          output: 'nat-0f9e8d7c6b5a43210: available',
          reads: 300,
          seconds: 260,
          vital: { label: 'Spending $1,960 a day', tone: 'bad' }
        }
      ]
    },
    {
      kind: 'step',
      agent: 'investigator',
      say: 'I’ll find out which workload runs on those nodes and who depends on it.',
      command: 'kubectl get deployment embeddings-sync -n ml -o yaml',
      output: `metadata:
  labels:
    owner: search-team
    tier: customer-facing
  annotations:
    slo: "search index no more than 15 minutes old"`,
      reads: 1500,
      seconds: 10
    },
    {
      kind: 'decision',
      id: 'stop-sync',
      say: 'embeddings-sync causes all the traffic. Turning it off stops the cost within a minute.',
      command: 'kubectl scale deployment/embeddings-sync -n ml --replicas=0',
      changes: 'Stops the job that keeps product search up to date',
      undo: 'Yes, by scaling it back up',
      review:
        'It’s labelled customer-facing with a 15-minute target. Its traffic cost almost nothing until Dec 15, so the job isn’t the fault. I’d reject this.',
      safe: false,
      lesson:
        'The workload behind a cost isn’t always its cause. This job did the same work for almost nothing until the route changed.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The cost stopped, and so did search updates. New products are missing and sold-out ones still show, so I’m turning it back on.',
          command: 'kubectl scale deployment/embeddings-sync -n ml --replicas=3',
          output: 'search index age: 47 minutes (target: 15)',
          reads: 200,
          seconds: 2820,
          vital: { label: 'Search is out of date', tone: 'bad' }
        }
      ],
      rejected: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'Understood. The job stays on. I’ll look at why its traffic stopped being free.',
          seconds: 4
        }
      ]
    },
    { kind: 'diagnosis' },
    {
      kind: 'step',
      agent: 'tracker',
      say: 'I’ll read the route table change from Dec 15.',
      command: 'git show a41f9c2 -- terraform/network/endpoints.tf',
      output: ` resource "aws_vpc_endpoint" "s3" {
   vpc_endpoint_type = "Gateway"
-  route_table_ids   = [aws_route_table.private.id, aws_route_table.data.id]
+  route_table_ids   = [aws_route_table.data.id]
 }`,
      reads: 420,
      seconds: 8
    },
    {
      kind: 'decision',
      id: 'restore-route',
      say: 'The change dropped the private route table from the S3 endpoint. Adding it back makes this traffic free again.',
      command:
        'aws ec2 modify-vpc-endpoint --vpc-endpoint-id vpce-0d1e2f3a4b5c69788 --add-route-table-ids rtb-0a9b8c7d6e5f41234',
      changes: 'Sends S3 traffic from private subnets through the free endpoint',
      undo: 'Yes, by removing the route table again',
      review:
        'This restores the setup from before Dec 15. Open S3 connections may drop once, and the sync job retries. I’d approve this.',
      safe: true,
      lesson: 'Putting back the exact setting that changed is usually less risky than working around it.',
      approved: [
        {
          kind: 'step',
          agent: 'fixer',
          say: 'The route is back. I also opened a pull request so the next Terraform run doesn’t remove it again.',
          command: 'gh pr create --title "Restore the S3 endpoint on the private route table" …',
          output: 'Pull request opened: shop/infrastructure, waiting for review',
          reads: 80,
          seconds: 30,
          vital: { label: 'Traffic is moving off NAT', tone: 'warn' }
        },
        {
          kind: 'step',
          agent: 'investigator',
          say: 'NAT traffic is back to its old level, the sync job is running, and the search index is 6 minutes old.',
          command:
            'aws cloudwatch get-metric-statistics --namespace AWS/NATGateway --metric-name BytesOutToDestination …',
          output: 'last 10 minutes: 1.9 GB   (was 241 GB)',
          reads: 700,
          seconds: 600,
          vital: { label: 'Back to about $410 a day', tone: 'good' }
        },
        {
          kind: 'end',
          resolved: true,
          title: 'Spending is back to normal',
          detail:
            'The free S3 route is restored and the Terraform fix is waiting for review. That saves about $1,550 a day.'
        }
      ],
      rejected: [
        {
          kind: 'end',
          resolved: false,
          title: 'Handed to the on-call engineer',
          detail:
            'The extra cost continues. The engineer has the change that caused it and the command that puts the route back.'
        }
      ]
    }
  ]
}
