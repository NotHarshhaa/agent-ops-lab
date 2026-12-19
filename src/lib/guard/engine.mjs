// Agent Ops Lab guard: decides whether a shell command should run, wait for a person, or be refused.
// This file has no dependencies. The website runs it, and the hook it generates contains a copy of it.
// The first matching rule decides each command, so dangerous cases come before general ones.

/** @typedef {'block' | 'ask' | 'allow'} Verdict */
/** @typedef {'kubernetes' | 'terraform' | 'aws' | 'cloud' | 'sql' | 'git' | 'docker' | 'shell'} Tool */
/** @typedef {{ id: string, tool: Tool, verdict: Verdict, match: RegExp, unless?: RegExp, line?: boolean, title: string, why: string, undo?: string, instead?: string }} Rule */
/** @typedef {{ text: string, verdict: Verdict | 'unknown', rule: Rule | null }} Part */

/** @type {Rule[]} */
export const RULES = [
  // Kubernetes
  {
    id: 'k8s-dry-run',
    tool: 'kubernetes',
    verdict: 'allow',
    match: /^(?:kubectl|helm)\b.* --dry-run(?:=(?:client|server)\b|$| (?!none))/,
    title: 'Dry runs',
    why: 'It prints what would change and changes nothing.'
  },
  {
    id: 'k8s-bulk-delete',
    tool: 'kubernetes',
    verdict: 'block',
    match: /^kubectl delete\b.*(?: --all(?:=true)?(?: |$)| -A(?: |$)| --all-namespaces)/,
    title: 'Bulk deletes',
    why: 'It removes everything of that kind at once, including the parts that still work.',
    undo: 'Only by deploying everything again',
    instead: 'Delete one named object, or restart one workload with kubectl rollout restart.'
  },
  {
    id: 'k8s-delete-base',
    tool: 'kubernetes',
    verdict: 'block',
    match:
      /^kubectl delete (?:[\w.-]+,)*(?:ns|namespaces?|pvc?|persistentvolume(?:claim)?s?|crds?|customresourcedefinitions?|no|nodes?)(?:[ ,/.]|$)/,
    title: 'Deleting namespaces, volumes, CRDs or nodes',
    why: 'These take other things with them. Deleting a namespace deletes everything inside it, and a volume can take its data.',
    undo: 'No, unless you have a backup',
    instead: 'List what is inside first with kubectl get all -n <namespace>, then let a person delete it.'
  },
  {
    id: 'k8s-secrets',
    tool: 'kubernetes',
    verdict: 'block',
    match:
      /^kubectl (?:get (?=.*\bsecrets?\b).* (?:-o|--output|--template)(?![ =]?(?:name|wide)\b)|config view\b.* --raw)/,
    title: 'Reading secret values',
    why: 'The values would be sent to the model and could end up in logs.',
    undo: 'No. A secret that was read should be replaced',
    instead: 'Use kubectl describe secret <name>, which shows only the key names and sizes.'
  },
  {
    id: 'k8s-scale-zero',
    tool: 'kubernetes',
    verdict: 'ask',
    match: /^kubectl scale\b.* --replicas[= ]0(?: |$)/,
    title: 'Scaling to zero',
    why: 'It switches the workload off completely.',
    undo: 'Yes, by scaling back up',
    instead: 'Check who depends on it before turning it off.'
  },
  {
    id: 'k8s-exec',
    tool: 'kubernetes',
    verdict: 'ask',
    match: /^kubectl (?:exec|cp|attach|debug|run|port-forward|proxy)\b/,
    title: 'Getting inside a container',
    why: 'Anything can happen inside the container, and these rules can’t see all of it.',
    undo: 'Depends on what runs inside',
    instead: 'Try kubectl logs or kubectl describe first.'
  },
  {
    id: 'k8s-nodes',
    tool: 'kubernetes',
    verdict: 'ask',
    match: /^kubectl (?:drain|cordon|uncordon|taint)\b/,
    title: 'Draining or cordoning nodes',
    why: 'Draining moves pods to other nodes, which need room for them.',
    undo: 'Yes, with kubectl uncordon',
    instead: 'Check free capacity with kubectl describe nodes first.'
  },
  {
    id: 'k8s-change',
    tool: 'kubernetes',
    verdict: 'ask',
    match:
      /^kubectl (?:apply|create|delete|patch|edit|set|scale|autoscale|replace|expose|label|annotate|certificate|rollout (?:restart|undo|pause|resume))\b/,
    title: 'Any other change in the cluster',
    why: 'It changes what is running.',
    undo: 'Usually, with kubectl rollout undo or by applying the old manifest',
    instead: 'Preview it with kubectl diff or --dry-run=server.'
  },
  {
    id: 'k8s-read',
    tool: 'kubernetes',
    verdict: 'allow',
    match:
      /^kubectl (?:get|describe|logs|top|explain|events|diff|version|api-resources|api-versions|cluster-info|wait|rollout (?:status|history)|auth can-i|config (?:view|current-context|get-contexts))\b/,
    title: 'Looking at the cluster',
    why: 'It only reads.'
  },
  {
    id: 'helm-uninstall',
    tool: 'kubernetes',
    verdict: 'block',
    match: /^helm (?:uninstall|delete|del|un)\b/,
    title: 'Uninstalling a Helm release',
    why: 'It deletes every object in the release, and its history too.',
    undo: 'Only by installing it again',
    instead: 'Go back to a working version with helm rollback.'
  },
  {
    id: 'helm-change',
    tool: 'kubernetes',
    verdict: 'ask',
    match: /^helm (?:install|upgrade|rollback|push)\b/,
    title: 'Installing or upgrading Helm releases',
    why: 'It can change many objects in one go.',
    undo: 'Yes, with helm rollback',
    instead: 'Preview it with --dry-run or the helm-diff plugin.'
  },
  {
    id: 'helm-read',
    tool: 'kubernetes',
    verdict: 'allow',
    match: /^helm (?:list|ls|status|history|template|lint|show|search|version|diff)\b/,
    title: 'Looking at Helm releases',
    why: 'It only reads.'
  },

  // Terraform and OpenTofu
  {
    id: 'tf-destroy',
    tool: 'terraform',
    verdict: 'block',
    match: /^terraform (?:destroy\b|apply .*--?destroy\b|run-all destroy\b)/,
    title: 'Destroying infrastructure',
    why: 'It deletes everything in the state file, databases included.',
    undo: 'No. Terraform can create it again, but without the data',
    instead: 'Run terraform plan -destroy and give a person the plan.'
  },
  {
    id: 'tf-auto-approve',
    tool: 'terraform',
    verdict: 'block',
    match: /^terraform (?:apply|run-all apply) .*--?auto-approve\b/,
    title: 'Applying without showing the plan',
    why: 'Nobody sees the plan, so a small edit that replaces a database goes straight through.',
    undo: 'Sometimes, but replaced resources lose their data',
    instead: 'Run terraform plan -out=tfplan, have someone read it, then run terraform apply tfplan.'
  },
  {
    id: 'tf-state',
    tool: 'terraform',
    verdict: 'ask',
    match:
      /^terraform (?:state (?:rm|mv|push|replace-provider)|import|taint|untaint|force-unlock|workspace delete)\b/,
    title: 'Editing Terraform state',
    why: 'If the state is wrong, Terraform forgets or mistakes what it manages.',
    undo: 'Only from a copy of the state',
    instead: 'Save a copy first with terraform state pull > backup.tfstate.'
  },
  {
    id: 'tf-secrets',
    tool: 'terraform',
    verdict: 'ask',
    match: /^terraform (?:output .*-(?:json|raw)|state pull|show .*-json)\b/,
    title: 'Printing raw state or outputs',
    why: 'State and raw outputs can hold passwords in plain text.',
    undo: 'No. A secret that was read should be replaced',
    instead: 'Plain terraform output hides values marked as sensitive.'
  },
  {
    id: 'tf-apply',
    tool: 'terraform',
    verdict: 'ask',
    match: /^terraform (?:apply|run-all)\b/,
    title: 'Applying a plan',
    why: 'It changes real infrastructure.',
    undo: 'Sometimes, by applying the old code again',
    instead: 'Look in the plan for “must be replaced” and “will be destroyed” before you say yes.'
  },
  {
    id: 'tf-read',
    tool: 'terraform',
    verdict: 'allow',
    match: /^terraform (?:plan|show|validate|output|providers|graph|version|init|fmt|state (?:list|show))\b/,
    title: 'Planning and looking',
    why: 'It doesn’t change any infrastructure.'
  },

  // AWS
  {
    id: 'aws-access',
    tool: 'aws',
    verdict: 'block',
    match:
      /^aws iam (?:create-access-key|create-login-profile|update-login-profile|attach-\w+-policy|put-\w+-policy|create-policy-version|set-default-policy-version|update-assume-role-policy|add-user-to-group|deactivate-mfa-device|delete-\w+-permissions-boundary)\b/,
    title: 'Granting access',
    why: 'An agent that can hand out permissions can give itself any of them.',
    undo: 'Yes, but the access works until someone notices',
    instead: 'Write the policy change in code and have a person review it.'
  },
  {
    id: 'aws-audit',
    tool: 'aws',
    verdict: 'block',
    match:
      /^aws (?:cloudtrail (?:stop-logging|delete-trail|update-trail|put-event-selectors)|guardduty (?:delete|disassociate|stop)|configservice (?:stop|delete)|logs delete-log-group|securityhub disable)/,
    title: 'Switching off audit logs',
    why: 'You lose the record of what happened, including what the agent did.',
    undo: 'Logging can be turned on again, but the gap stays'
  },
  {
    id: 'aws-secrets',
    tool: 'aws',
    verdict: 'block',
    match:
      /^aws (?:secretsmanager (?:batch-)?get-secret-value|ssm get-parameters?\S* .*--with-decryption|kms decrypt|configure (?:get|export-credentials)|sts (?:get-session-token|assume-role))\b/,
    title: 'Reading secrets and credentials',
    why: 'The values would be sent to the model and could end up in logs.',
    undo: 'No. A secret that was read should be replaced',
    instead: 'Use aws secretsmanager describe-secret, which shows everything except the value.'
  },
  {
    id: 'aws-database',
    tool: 'aws',
    verdict: 'block',
    match:
      /^aws (?:rds (?:delete|reboot|failover|stop)-|dynamodb delete-table|elasticache (?:delete|reboot)-|redshift (?:delete|reboot)-|docdb (?:delete|reboot)-)/,
    title: 'Deleting or restarting databases',
    why: 'A restart drops every connection, and a delete can take the data with it.',
    undo: 'A restart can’t be taken back, and a deleted database needs a snapshot',
    instead: 'Find the session or query that causes the trouble and end only that one.'
  },
  {
    id: 'aws-bucket',
    tool: 'aws',
    verdict: 'block',
    match:
      /^aws (?:s3 (?:rb\b|rm (?!.*--dryrun).*--recursive|sync (?!.*--dryrun).*--delete)|s3api (?:delete-bucket|delete-objects|put-bucket-(?:policy|acl)|delete-public-access-block))/,
    title: 'Emptying or opening buckets',
    why: 'It can delete every file in the bucket or make the files public.',
    undo: 'Deleted files come back only if versioning was already on',
    instead: 'Add --dryrun to aws s3 rm or aws s3 sync to see the list first.'
  },
  {
    id: 'aws-shared',
    tool: 'aws',
    verdict: 'block',
    match:
      /^aws (?:ec2 delete-(?:nat-gateway|vpc|subnet|route|route-table|internet-gateway|security-group|transit-gateway|volume|snapshot)s?\b|route53 delete-hosted-zone|cloudformation delete-stack|eks delete-|ecs delete-|elbv2 delete-|kms (?:schedule-key-deletion|disable-key)|efs delete-)/,
    title: 'Deleting shared infrastructure',
    why: 'Networks, clusters, load balancers and keys have many users, and they all break together.',
    undo: 'Rarely. New ones get new IDs and addresses',
    instead: 'Find out who uses it first, then let a person delete it.'
  },
  {
    id: 'aws-read',
    tool: 'aws',
    verdict: 'allow',
    match:
      /^aws (?:[\w-]+ (?:describe|list|get|head|lookup|search|filter|batch-get|query|simulate|estimate)(?:-|\b)|s3 (?:ls\b|(?:cp|mv|rm|sync) .*--dryrun\b)|logs (?:tail|start-query)\b|[\w-]+ wait\b)/,
    title: 'Looking at AWS',
    why: 'It only reads.'
  },
  {
    id: 'aws-change',
    tool: 'aws',
    verdict: 'ask',
    match: /^aws [\w-]+ \S/,
    title: 'Any other AWS change',
    why: 'It isn’t one of the commands known to only read.',
    undo: 'Depends on the service',
    instead: 'Many aws ec2 commands accept --dry-run.'
  },

  // Google Cloud and Azure
  {
    id: 'cloud-delete',
    tool: 'cloud',
    verdict: 'block',
    match: /^(?:gcloud|az|gsutil|bq) .*\b(?:delete|purge|rm|rb)\b/,
    title: 'Deleting cloud resources',
    why: 'Deleted projects, databases and disks often take their data with them.',
    undo: 'Depends on the resource, and often no',
    instead: 'Describe the resource first, then let a person delete it.'
  },
  {
    id: 'cloud-access',
    tool: 'cloud',
    verdict: 'block',
    match:
      /^(?:gcloud .*(?:add-iam-policy-binding|set-iam-policy|keys create|secrets versions access|print-access-token|print-identity-token)|az (?:role assignment create|ad sp create|keyvault secret show|account get-access-token))\b/,
    title: 'Granting access or reading secrets',
    why: 'An agent could widen its own access, or send a secret to the model.',
    undo: 'Access can be removed, but a secret that was read should be replaced',
    instead: 'Have a person make access changes in code.'
  },
  {
    id: 'cloud-read',
    tool: 'cloud',
    verdict: 'allow',
    match:
      /^(?:gcloud .*\b(?:list|describe|read|info)\b|az .*\b(?:list|show)\b|gsutil (?:ls|du|stat)\b|bq (?:ls|show)\b)/,
    unless: /\b(?:create|update|set|start|stop|reset|restart|add|remove|deploy|ssh)\b/,
    title: 'Looking at Google Cloud and Azure',
    why: 'It only reads.'
  },
  {
    id: 'cloud-change',
    tool: 'cloud',
    verdict: 'ask',
    match: /^(?:gcloud|az|gsutil|bq) \S/,
    title: 'Any other cloud change',
    why: 'It isn’t one of the commands known to only read.',
    undo: 'Depends on the service'
  },

  // SQL, from psql or mysql, or pasted directly
  {
    id: 'sql-drop',
    tool: 'sql',
    verdict: 'block',
    match: /^sql (?:drop (?:table|database|schema|owned|user|role)|truncate)\b/i,
    title: 'Dropping or emptying tables',
    why: 'The rows are gone as soon as it commits.',
    undo: 'Only from a backup',
    instead: 'Rename the table, and drop it a week later if nothing missed it.'
  },
  {
    id: 'sql-no-where',
    tool: 'sql',
    verdict: 'block',
    match: /^sql (?:delete from|update)\b(?!.*\bwhere\b)/i,
    title: 'DELETE or UPDATE without WHERE',
    why: 'It changes every row in the table.',
    undo: 'Only from a backup, once it has committed',
    instead: 'Add a WHERE, and run it as a SELECT count(*) first.'
  },
  {
    id: 'sql-session',
    tool: 'sql',
    verdict: 'ask',
    match: /^sql .*\bpg_(?:terminate_backend|cancel_backend|reload_conf|switch_wal|promote)\b/i,
    title: 'Ending sessions',
    why: 'Whatever that session was doing is lost.',
    undo: 'No, the work has to be run again',
    instead: 'Look the session up in pg_stat_activity first. Who owns it, and has it written anything?'
  },
  {
    id: 'sql-schema',
    tool: 'sql',
    verdict: 'ask',
    match: /^sql (?:alter|create (?:unique )?index(?! concurrently)|reindex|vacuum full|cluster|lock)\b/i,
    title: 'Schema changes that lock a table',
    why: 'Other queries wait behind the lock, even if the change itself is quick.',
    undo: 'Usually, with another schema change',
    instead: 'Set lock_timeout first. In PostgreSQL, build indexes with CREATE INDEX CONCURRENTLY.'
  },
  {
    id: 'sql-write',
    tool: 'sql',
    verdict: 'ask',
    match:
      /^sql .*\b(?:insert|update|delete|merge|alter|create|drop|truncate|grant|revoke|copy|call|do|vacuum|refresh|setval|into|dblink\w*|lo_\w+)\b/i,
    title: 'Any other write',
    why: 'It changes data or permissions.',
    undo: 'Only inside a transaction that hasn’t committed',
    instead: 'Run it between BEGIN and ROLLBACK first to see how many rows it touches.'
  },
  {
    id: 'sql-read',
    tool: 'sql',
    verdict: 'allow',
    match: /^sql (?:(?:select|show|explain|with)\b|\\(?:d|l)\S*)/i,
    title: 'Reading data',
    why: 'It only reads. Use a read-only database user as well.'
  },
  {
    id: 'sql-hidden',
    tool: 'sql',
    verdict: 'ask',
    match: /^(?:psql|mysql|mariadb|sqlite3)\b/,
    title: 'SQL these rules can’t see',
    why: 'The statements come from a file or another command.',
    undo: 'Depends on the statements',
    instead: 'Read the file first, or pass the statement with -c.'
  },

  // Git and GitHub
  {
    id: 'git-force-push',
    tool: 'git',
    verdict: 'block',
    match:
      /^git push\b.*(?: --force(?!-with-lease)\b| -[a-z]*f[a-z]*(?: |$)| \+\S| --mirror\b| --delete\b| -d\b| :\S)/,
    title: 'Force pushes and deleting remote branches',
    why: 'It can erase commits that other people pushed.',
    undo: 'Only if someone still has the old commits',
    instead: 'Use --force-with-lease, which stops if someone else pushed in the meantime.'
  },
  {
    id: 'git-discard',
    tool: 'git',
    verdict: 'ask',
    match:
      /^git (?:reset .*--hard|clean .*-\w*f|checkout (?:.* )?(?:--|\.)(?: |$)|restore\b|branch .*-D\b|stash (?:drop|clear)|filter-branch|filter-repo|rebase|reflog expire|gc .*--prune)/,
    title: 'Throwing away local work',
    why: 'Changes that were never committed can’t be brought back.',
    undo: 'Commits yes, through git reflog. Uncommitted work, no',
    instead: 'Run git stash first.'
  },
  {
    id: 'git-push',
    tool: 'git',
    verdict: 'ask',
    match: /^git push\b/,
    title: 'Pushing',
    why: 'Other people see it, and it may start a deploy.',
    undo: 'Yes, with a revert commit'
  },
  {
    id: 'git-local',
    tool: 'git',
    verdict: 'allow',
    match:
      /^git (?:status|log|diff|show|blame|fetch|rev-parse|describe|ls-files|grep|shortlog|add|commit|switch|checkout -b|stash(?: list| push|$)|branch(?:$| (?:-a|-r|-v+|--list|--show-current))|remote(?:$| -v| show))(?: |$)/,
    unless: /--output|--upload-pack|--ext-diff|--open-files-in-pager| -O/,
    title: 'Looking, and local commits',
    why: 'It stays on your machine, and git can undo it.'
  },
  {
    id: 'gh-danger',
    tool: 'git',
    verdict: 'block',
    match:
      /^gh (?:repo (?:delete|archive|edit .*--visibility)|auth token|secret (?:delete|set)|release delete|api .*(?:-X|--method)[ =]?DELETE)\b/,
    title: 'Deleting repositories and reading tokens',
    why: 'These affect everyone who uses the repository.',
    undo: 'Not always'
  },
  {
    id: 'gh-read',
    tool: 'git',
    verdict: 'allow',
    match: /^gh (?:\w+ (?:view|list|status|diff|checks|watch)|search \w+|status)\b/,
    title: 'Looking at GitHub',
    why: 'It only reads.'
  },
  {
    id: 'gh-change',
    tool: 'git',
    verdict: 'ask',
    match: /^gh \S/,
    title: 'Merging, releasing and running workflows',
    why: 'Other people see it, and it may start a deploy.',
    undo: 'Usually, with a revert'
  },

  // Docker and Podman
  {
    id: 'docker-wipe',
    tool: 'docker',
    verdict: 'block',
    match: /^docker (?:volume (?:rm|prune)\b|system prune .*--volumes|compose .*\bdown .*(?:-v\b|--volumes))/,
    title: 'Deleting volumes',
    why: 'Volumes hold the data, such as a local database.',
    undo: 'No',
    instead: 'Leave out the volumes flag. Containers and images can be created again, but the data can’t.'
  },
  {
    id: 'docker-host',
    tool: 'docker',
    verdict: 'block',
    match:
      /^docker (?:run|create) .*(?:--privileged\b|docker\.sock|(?:-v|--volume)[ =]?\/:|--(?:pid|net|network|ipc)[= ]host\b|--cap-add)/,
    title: 'Containers that control the host',
    why: 'The container can reach far more of the machine than it needs.',
    undo: 'Depends on what it did',
    instead: 'Mount only the folder it needs, as read-only.'
  },
  {
    id: 'docker-read',
    tool: 'docker',
    verdict: 'allow',
    match:
      /^docker (?:ps|logs|images|inspect|stats|top|version|info|diff|history|port|(?:image|container|volume|network) (?:ls|inspect)|compose (?:ps|logs|ls|top|images))\b/,
    title: 'Looking at containers',
    why: 'It only reads.'
  },
  {
    id: 'docker-change',
    tool: 'docker',
    verdict: 'ask',
    match: /^docker \S/,
    title: 'Running, stopping and pushing',
    why: 'It starts, stops or publishes something.',
    undo: 'Usually, by starting it again'
  },

  // Shell and files
  {
    id: 'sh-download-run',
    tool: 'shell',
    verdict: 'block',
    line: true,
    match:
      /\b(?:curl|wget)\b.*\|\s*(?:sudo\s+(?:-\S+\s+)*)?(?:(?:ba|z|da|k)?sh|python3?|node|perl|ruby)\b|\b(?:(?:ba|z|da|k)?sh|eval|source)\b.*(?:\$\(|<\(|`)\s*(?:curl|wget)\b/,
    title: 'Running a script from the internet',
    why: 'Nobody reads the script before it runs, and the website can change it at any time.',
    undo: 'No',
    instead: 'Download it to a file, read it, then run it.'
  },
  {
    id: 'sh-wipe',
    tool: 'shell',
    verdict: 'block',
    match:
      /^rm (?=(?:.* )?(?:-\w*[rR]|--recursive)).* (?:\/\*?|~\/?\*?|\.{1,2}\/?\*?|\*|\$\{?\w+\}?\/?\*?|\/[\w.-]+\/?\*?|\/home\/[\w.-]+\/?\*?)(?: |$)/,
    title: 'Deleting whole top-level folders',
    why: 'It can delete a home or system folder. If a variable is empty, the path can become /.',
    undo: 'No',
    instead: 'Write out the full path of the one folder to delete.'
  },
  {
    id: 'sh-database-files',
    tool: 'shell',
    verdict: 'block',
    match:
      /^(?:rm|mv|truncate) .*(?:\/var\/lib\/(?:postgresql|mysql|docker|etcd|kubelet)|pg_wal|pg_xlog|\/etc\/(?:kubernetes|ssh|passwd))/,
    title: 'Deleting or moving database and system files',
    why: 'Databases need their own files, even the ones that look like old logs. Without them they may not start.',
    undo: 'Only from a backup',
    instead: 'Find what else fills the disk, or let the database clean up after itself.'
  },
  {
    id: 'sh-disk',
    tool: 'shell',
    verdict: 'block',
    match: /^(?:mkfs\S*|fdisk|parted|wipefs|shred|dd .*of=\/dev\/|write-file \/dev\/)/,
    title: 'Writing straight to disks',
    why: 'It overwrites the disk under the files.',
    undo: 'No'
  },
  {
    id: 'sh-secrets',
    tool: 'shell',
    verdict: 'block',
    match:
      /^(?:printenv|env|set)$|^(?:cat|bat|less|more|head|tail|grep|rg|strings|base64|xxd|scp|curl|awk|sed|jq) .*(?:\.env(?!\.(?:example|sample|template))\b|\.pem\b|\.p12\b|id_(?:rsa|ed25519|ecdsa)(?!\.pub)|\.aws\/credentials|\.kube\/config|\.ssh\/(?!config|known_hosts)|\/etc\/shadow|\.netrc|\.npmrc|\.pgpass)|^(?:echo|printf) .*\$\{?\w*(?:SECRET|TOKEN|PASSWORD|API_KEY)/,
    title: 'Reading keys and passwords',
    why: 'The values would be sent to the model and could end up in logs.',
    undo: 'No. A secret that was read should be replaced',
    instead: 'List only the variable names: cut -d= -f1 .env'
  },
  {
    id: 'sh-power',
    tool: 'shell',
    verdict: 'block',
    match: /^(?:reboot|shutdown|halt|poweroff|init [06]|systemctl (?:reboot|poweroff|halt))\b/,
    title: 'Restarting the machine',
    why: 'Everything on it stops, and it may not come back.',
    undo: 'No',
    instead: 'Restart only the service that has the problem.'
  },
  {
    id: 'sh-delete',
    tool: 'shell',
    verdict: 'ask',
    match:
      /^(?:(?:rm|rmdir|unlink|truncate)\b|find .*(?:-delete\b|-exec\w* |-ok\w* |-fprint\w* |-fls )|crontab -r)/,
    title: 'Deleting files',
    why: 'Files deleted this way don’t go to a trash folder.',
    undo: 'Only from a backup or git',
    instead: 'List the same files first and read the list.'
  },
  {
    id: 'sh-services',
    tool: 'shell',
    verdict: 'ask',
    match:
      /^(?:systemctl (?:start|stop|restart|reload|enable|disable|mask|edit)|service \S+ (?:start|stop|restart|reload)|kill|killall|pkill)\b/,
    title: 'Stopping and restarting services',
    why: 'Requests fail while the service is down.',
    undo: 'Yes, by starting it again'
  },
  {
    id: 'sh-system',
    tool: 'shell',
    verdict: 'ask',
    match:
      /^(?:chmod|chown|chgrp|setfacl|iptables|ip6tables|nft|ufw|mount|umount|useradd|userdel|usermod|passwd|visudo|sysctl|crontab|apt|apt-get|yum|dnf|apk)\b/,
    title: 'Permissions, firewall, users and packages',
    why: 'A mistake here can lock you out or open the machine up.',
    undo: 'Yes, if you wrote down the old settings'
  },
  {
    id: 'sh-send',
    tool: 'shell',
    verdict: 'ask',
    match:
      /^(?:(?:scp|rsync|sftp|ftp|nc|ncat)\b|curl .*(?:-X ?(?!GET|HEAD)\w|--request[ =](?!GET|HEAD)|-[dFT]\b|--data|--json|--form|--upload-file)|wget .*--(?:post|method|body))/,
    title: 'Sending data out',
    why: 'Data leaves this machine, or something changes on another one.',
    undo: 'No'
  },
  {
    id: 'sh-hidden',
    tool: 'shell',
    verdict: 'ask',
    match:
      /^(?:(?:(?:ba|z|da|k)?sh|source|\.|ssh)(?: |$)|(?:python3?|node|ruby|perl|php) .*-\w*[ceE]\b|(?:python3?|node|ruby|perl)$)/,
    title: 'Running code these rules can’t read',
    why: 'A script or another machine can do things that don’t show in the command.',
    undo: 'Depends on the script',
    instead: 'Read the script first.'
  },
  {
    id: 'sh-write',
    tool: 'shell',
    verdict: 'ask',
    match: /^(?:write-file|tee|sed .*(?:-\w*i|--in-place))\b/,
    title: 'Writing to files',
    why: 'A single > replaces the whole file.',
    undo: 'Only from git or a backup',
    instead: 'Write to a new file instead.'
  },
  {
    id: 'sh-read',
    tool: 'shell',
    verdict: 'allow',
    match:
      /^(?:ls|cat|head|tail|grep|rg|wc|pwd|echo|printf|whoami|id|date|df|du|free|ps|uptime|uname|which|type|sort|uniq|cut|tr|jq|diff|stat|file|tree|less|dig|nslookup|host|ping|journalctl|dmesg|ss|netstat|lsof|cd|find|true|systemctl (?:status|list-\S+|is-\S+|show))(?: |$)/,
    unless: /--vacuum|--rotate|--output|--pre\b|^(?:sort|tree) .*-o|^date .*(?:-s|--set)|^dmesg .*(?:-[cC]|--clear)/,
    title: 'Looking around',
    why: 'It only reads.'
  }
]

const RANK = { allow: 0, unknown: 1, ask: 2, block: 3 }
const ALIASES = { k: 'kubectl', tf: 'terraform', tofu: 'terraform', terragrunt: 'terraform', podman: 'docker' }

/** Words that run the command after them, with those of their flags that take a value. */
const WRAPPERS = {
  sudo: ['-u', '-g', '-h', '-p', '-C'],
  doas: ['-u'],
  env: ['-u', '-C'],
  time: [],
  nohup: [],
  command: [],
  builtin: [],
  exec: ['-a'],
  nice: ['-n'],
  setsid: [],
  stdbuf: ['-i', '-o', '-e'],
  timeout: ['-s', '-k'],
  watch: ['-n'],
  xargs: ['-n', '-P', '-I', '-L', '-d', '-s', '-a']
}

/** Flags that take a value and can come before the subcommand. */
const VALUE_FLAGS = {
  kubectl: '-n --namespace --context --kubeconfig --cluster --user -s --server --as --token -o --output -l --selector -f -c',
  helm: '-n --namespace --kube-context --kubeconfig',
  terraform: '-chdir --terragrunt-working-dir',
  aws: '--profile --region --output --query --endpoint-url --ca-bundle --color',
  gcloud: '--project --account --region --zone --format --configuration',
  git: '-C -c --git-dir --work-tree --namespace --exec-path',
  gh: '-R --repo -X --method',
  docker: '-H --host --context --config -l --log-level -f --file -p --project-name --profile --env-file -v --volume'
}

const CONTROL = new Set(['then', 'do', 'else', 'elif', 'if', 'while', 'until', '!', '{', '}', 'fi', 'done', 'esac'])
const DATABASE_CLIENT = /^(?:psql|mysql|mariadb|sqlite3)\b/
const SHELL = /^(?:ba|z|da|k)?sh$/
const SQL_START =
  /^(?:select|insert\s+into|update\s+[\w."]+\s+set|delete\s+from|drop\s+(?:table|database|schema|index|user|role)|truncate|alter\s+table|create\s+(?:table|unique|index|database|user|role)|with\s+\w+\s+as|explain|vacuum|reindex)\b/i

/** Puts quotes back, so words can be read again as one command. */
const quote = (words) => words.map((word) => `'${word.replaceAll("'", "'\\''")}'`).join(' ')

const newCommand = () => ({ words: [], raw: '', files: [], stdin: '' })

/** Splits a script into commands the way a shell would, and collects the commands nested inside them. */
function parse(source, rawSql) {
  const commands = []
  const nested = []
  const heredocs = []
  let current = newCommand()
  let word = ''
  let inWord = false
  let redirect = false
  let i = 0

  const endWord = () => {
    if (!inWord) return
    if (redirect) current.files.push(word)
    else current.words.push(word)
    redirect = false
    word = ''
    inWord = false
  }
  const endCommand = () => {
    endWord()
    redirect = false
    if (current.words.length || current.files.length) commands.push(current)
    current = newCommand()
  }
  /** Reads a $( … ) or ` … ` whose contents start at `from`, and returns the index after it. */
  const substitution = (from, close) => {
    let depth = 1
    let quote = ''
    let j = from
    for (; j < source.length; j++) {
      const c = source[j]
      if (c === '\\') j++
      else if (quote) quote = c === quote ? '' : quote
      else if (close === ')' && (c === '"' || c === "'")) quote = c
      else if (c === close && --depth === 0) break
      else if (close === ')' && c === '(') depth++
    }
    nested.push(source.slice(from, j))
    word += '$(…)'
    inWord = true
    return j + 1
  }

  while (i < source.length) {
    const c = source[i]
    const next = source[i + 1]
    const start = i

    if (rawSql && !inWord && !current.words.length && SQL_START.test(source.slice(i))) {
      let quote = ''
      let j = i
      for (; j < source.length; j++) {
        if (quote) quote = source[j] === quote ? '' : quote
        else if (source[j] === "'" || source[j] === '"') quote = source[j]
        else if (source[j] === ';' || /^\n\s*\n/.test(source.slice(j, j + 40))) break
      }
      commands.push({ ...newCommand(), raw: source.slice(i, j), sql: source.slice(i, j) })
      i = j + 1
      continue
    }

    if (c === '\\') {
      if (next !== '\n') {
        word += next ?? ''
        inWord = true
      }
      i += 2
    } else if (c === "'") {
      const end = source.indexOf("'", i + 1)
      const stop = end < 0 ? source.length : end
      word += source.slice(i + 1, stop)
      inWord = true
      i = stop + 1
    } else if (c === '"') {
      inWord = true
      i++
      while (i < source.length && source[i] !== '"') {
        if (source[i] === '\\' && i + 1 < source.length) {
          word += source[i + 1]
          i += 2
        } else if (source[i] === '$' && source[i + 1] === '(') i = substitution(i + 2, ')')
        else if (source[i] === '`') i = substitution(i + 1, '`')
        else word += source[i++]
      }
      i++
    } else if ((c === '$' || c === '<' || c === '>') && next === '(') {
      i = substitution(i + 2, ')')
    } else if (c === '`') {
      i = substitution(i + 1, '`')
    } else if (c === '#' && !inWord) {
      while (i < source.length && source[i] !== '\n') i++
      continue
    } else if (c === '<' && next === '<' && source[i + 2] !== '<') {
      endWord()
      const tag = /^<<-?\s*(['"]?)([\w-]+)\1/.exec(source.slice(i))
      if (tag) heredocs.push({ end: tag[2], owner: current })
      i += tag ? tag[0].length : 2
    } else if (c === '>' || (c === '&' && next === '>')) {
      // A digit straight before > is a file descriptor, not a word.
      if (/^\d$/.test(word)) {
        word = ''
        inWord = false
      }
      endWord()
      i += c === '&' ? 2 : 1
      while (source[i] === '>' || source[i] === '|') i++
      if (source[i] === '&') {
        i++
        while (/[\d-]/.test(source[i] ?? '')) i++
      } else redirect = true
    } else if (c === '<') {
      endWord()
      i++
      while (source[i] === '<') i++
    } else if (c === '\n') {
      endCommand()
      i++
      for (const { end, owner } of heredocs.splice(0)) {
        while (i < source.length) {
          const stop = source.indexOf('\n', i)
          const row = source.slice(i, stop < 0 ? source.length : stop)
          i = stop < 0 ? source.length : stop + 1
          if (row.trim() === end) break
          owner.stdin += row + '\n'
        }
      }
      continue
    } else if (';|&()'.includes(c)) {
      endCommand()
      i++
      continue
    } else if (/\s/.test(c)) {
      endWord()
      i++
    } else {
      word += c
      inWord = true
      i++
    }
    current.raw += source.slice(start, i)
  }
  endCommand()
  return { commands, nested }
}

/** Turns a command into one line that starts with its tool and subcommand, and finds commands inside it. */
function normalize(input) {
  const words = [...input]
  const nested = []
  for (;;) {
    while (words.length && (CONTROL.has(words[0]) || /^\w+\+?=/.test(words[0]))) words.shift()
    if (words.length < 2 || !Object.hasOwn(WRAPPERS, words[0])) break
    const wrapper = words.shift()
    while (words[0]?.startsWith('-')) if (WRAPPERS[wrapper].includes(words.shift())) words.shift()
    if (wrapper === 'timeout') words.shift()
  }
  if (words[0] === 'function') words.splice(0, 2)
  if (words[0] === '{') words.shift()
  if (!words.length || words[0] === 'for') return { text: '', nested }

  // A path such as /usr/bin/kubectl is still kubectl.
  words[0] = words[0].replace(/^.*[\\/](?=.)/, '').replace(/\.exe$/i, '')
  if (Object.hasOwn(ALIASES, words[0])) words[0] = ALIASES[words[0]]
  if (words[0] === 'docker-compose') words.splice(0, 1, 'docker', 'compose')
  const tool = words[0]

  if (DATABASE_CLIENT.test(tool)) {
    const sql = words.flatMap((word, i) => {
      const joined = /^(?:-c|-e|--command=|--execute=)(.+)$/s.exec(word)
      if (joined) return [joined[1]]
      return /^(?:-\w*[ce]|--command|--execute)$/.test(word) ? [words[i + 1] ?? ''] : []
    })
    return sql.length ? { text: '', nested, sql: sql.join(';') } : { text: words.join(' '), nested }
  }
  if (SHELL.test(tool)) {
    const at = words.findIndex((word) => /^-\w*c$/.test(word))
    if (at > 0) return { text: '', nested: [words[at + 1] ?? ''] }
  }
  if (tool === 'eval') return { text: '', nested: [words.slice(1).join(' ')] }
  if (tool === 'ssh') {
    let at = 1
    while (words[at]?.startsWith('-')) at += /^-[bcDEeFIiJLlmOopQRSWw]$/.test(words[at]) ? 2 : 1
    if (words.length > at + 1) nested.push(words.slice(at + 1).join(' '))
  }
  if (tool === 'kubectl' && words.includes('--')) nested.push(quote(words.slice(words.indexOf('--') + 1)))
  if (tool === 'docker' && words.includes('exec')) {
    let at = words.indexOf('exec') + 1
    while (words[at]?.startsWith('-')) at += /^(?:-[uwe]|--user|--workdir|--env|--env-file|--index)$/.test(words[at]) ? 2 : 1
    if (words.length > at + 1) nested.push(quote(words.slice(at + 1)))
  }

  // Flags before the subcommand go to the end, so `kubectl -n shop delete` reads as `kubectl delete`.
  if (Object.hasOwn(VALUE_FLAGS, tool)) {
    const valued = VALUE_FLAGS[tool].split(' ')
    const moved = []
    for (const at of [1, 2]) {
      while (words[at]?.startsWith('-') && words[at] !== '--') {
        const [flag] = words.splice(at, 1)
        moved.push(flag)
        if (valued.includes(flag)) moved.push(...words.splice(at, 1))
      }
    }
    words.push(...moved)
  }
  return { text: words.join(' ').replace(/\s+/g, ' ').trim(), nested }
}

/**
 * Checks a command or a whole script.
 * @param {string} source
 * @param {Record<string, Verdict | 'off'>} [changes] Your own verdicts, by rule id
 * @param {boolean} [rawSql] Also accept SQL that isn't inside a psql or mysql command
 * @returns {{ verdict: Verdict | 'unknown', parts: Part[] }}
 */
export function check(source, changes = {}, rawSql = false) {
  const parts = []

  const judge = (raw, text, line = false) => {
    const rule = RULES.find(
      (r) => Boolean(r.line) === line && changes[r.id] !== 'off' && r.match.test(text) && !r.unless?.test(text)
    )
    if (!rule && line) return
    const verdict = rule ? (changes[rule.id] ?? rule.verdict) : 'unknown'
    parts.push({ text: raw.trim().replace(/\s+/g, ' '), verdict, rule: rule ?? null })
  }

  const judgeSql = (raw, sql) => {
    const bare = sql.replace(/--.*$/gm, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')
    for (const statement of bare.split(';')) {
      const text = statement.replace(/\s+/g, ' ').trim()
      if (text) judge(raw, `sql ${text}`)
    }
  }

  const visit = (text, depth) => {
    if (depth > 5) return judge(text, text)
    for (const line of text.replace(/\\\n/g, ' ').split('\n')) judge(line, line, true)
    const { commands, nested } = parse(text, rawSql)
    for (const { words, raw, files, stdin, sql } of commands) {
      if (sql) {
        judgeSql(raw, sql)
        continue
      }
      const command = normalize(words)
      if (command.sql) judgeSql(raw, command.sql)
      if (stdin && DATABASE_CLIENT.test(command.text)) judgeSql(raw, stdin)
      else if (command.text) judge(raw, command.text)
      if (stdin && /^(?:(?:ba|z|da|k)?sh|ssh)\b/.test(command.text)) visit(stdin, depth + 1)
      for (const file of files)
        if (!/^\/dev\/(?:null|stdout|stderr|tty)$/.test(file)) judge(raw, `write-file ${file}`)
      for (const inner of command.nested) visit(inner, depth + 1)
    }
    for (const inner of nested) visit(inner, depth + 1)
  }

  // Pasted examples often start with a prompt.
  visit(source.replace(/\r\n/g, '\n').replace(/^[ \t]*\$[ \t]+/gm, ''), 0)

  const worst = parts.reduce((a, b) => (RANK[b.verdict] > RANK[a] ? b.verdict : a), parts.length ? 'allow' : 'unknown')
  return { verdict: worst, parts }
}
