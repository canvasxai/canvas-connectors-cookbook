# Security And Deployment

Canvas Connectors is useful only if teams can trust it with real app access. This page describes the security model, audit expectations, and deployment options.

## Security Model

Connectors should enforce four boundaries:

1. Actor boundary: who is making the request.
2. App boundary: which connected app and account may be used.
3. Tool boundary: which operation may be performed.
4. Data boundary: which records, files, projects, channels, or customers may be read or changed.

The agent should never receive raw app credentials. It should receive tool results.

## Identity

Use one of these identity modes:

| Mode | Use When | Tradeoff |
| --- | --- | --- |
| User-delegated OAuth | The agent acts for a person. | Best permission fidelity, requires user consent and refresh-token handling. |
| Service account | The workflow is owned by a team or system. | Easier automation, needs careful scope control. |
| Personal access token | The app does not support OAuth or the deployment is simple. | Simple setup, weaker lifecycle controls. |
| Local credential | Air-gapped or private app access. | Highest environment control, more ops work. |

## Permission Patterns

Recommended defaults:

- Start with read-only app scopes.
- Add write scopes only for specific workflows.
- Keep external messaging separate from data lookup.
- Use per-environment API keys.
- Prefer one key per automation.
- Revoke keys when ownership changes.
- Require approval for destructive or external actions.

High-risk operations:

- Posting to customer-visible Slack channels.
- Sending email.
- Updating CRM records.
- Creating invoices or payment objects.
- Deleting records.
- Exporting large datasets.
- Changing permissions or sharing settings.

## Approval Policy

An approval prompt should make the risk legible.

Include:

- Actor.
- App.
- Action.
- Destination or target record.
- Proposed message or payload.
- Source evidence used by the agent.
- Expiration time for the approval.

Good approval prompt:

```text
Approve Slack post?

Actor: Saurabh
App: Slack
Target: #eng-updates
Reason: Summarize Linear ENG-123
Message:
ENG-123 is blocked on OAuth callback validation...
```

Avoid vague prompts such as:

```text
Approve tool call?
```

## Audit Log

A useful audit log answers:

- Who initiated the request?
- Which key or token was used?
- Which app and tool were called?
- What resource was targeted?
- Was approval required?
- Who approved or denied it?
- Did the call succeed?
- How long did it take?
- Which agent run or conversation caused it?

Minimum fields:

```text
timestamp
actor_id
token_id
tool_name
app
resource_id
approval_id
success
duration_ms
agent_run_id
```

Do not log full message bodies or source documents by default. Log metadata and references. Store payloads only when your retention policy explicitly allows it.

## Current Public MCP Audit Behavior

The current public MCP server records executed public tool calls. Each tool handler writes success or failure metadata after the handler runs.

Be precise in external copy:

- Good: "Executed connector tool calls are written to the audit log."
- Good: "Policy denials are audit events when they reach the Connectors policy layer."
- Avoid: "Every HTTP request is written to the tool-call audit log."

Authentication failures, method validation failures, and rate-limit denials may happen before the tool handler. Those should be captured by platform access logs or a separate security audit stream.

## Data Handling

Recommended controls:

- Encrypt app credentials at rest.
- Redact secrets from logs.
- Keep raw indexed content out of observability tools.
- Apply source-app permissions to search results.
- Truncate very large content reads.
- Separate app-connection metadata from secret values.
- Keep sync workers and agent runtime logs structured.
- Use retention windows for audit data and indexed content.

## Deployment Options

### Sandbox

Sandbox is for learning and evaluation.

Use it for:

- Trying the cookbook.
- Connecting non-production app accounts.
- Testing MCP clients.
- Validating approval flows.
- Running demos.

Recommended controls:

- No production credentials.
- Short-lived API keys.
- Synthetic or low-risk data.
- Visible environment label.

### Managed Production

Managed production is for teams that want the fastest path to hosted Connectors.

Use it for:

- Standard SaaS app integrations.
- Teams that do not need private network access.
- Workflows where managed audit, OAuth, and sync are acceptable.

Recommended controls:

- SSO.
- SCIM or automated user lifecycle.
- Workspace-level app connection policy.
- SIEM export.
- Separate staging workspace.

### Your Own Cloud

Your own cloud is for teams with network, compliance, or data residency requirements.

Use it for:

- VPC-only apps.
- Customer-managed keys.
- Private databases.
- Enterprise log pipelines.
- Strict data residency.

Recommended controls:

- Private subnets for internal services.
- Egress allowlists for SaaS APIs.
- Cloud KMS for secret encryption.
- Centralized audit export.
- Backup and restore tests.
- Infrastructure-as-code review.

### Air-Gapped

Air-gapped deployment is for environments with no public internet path.

Use it for:

- Defense or regulated networks.
- Offline review systems.
- On-prem apps.
- Local-only model deployments.

Recommended controls:

- Internal package mirror.
- Internal model endpoint.
- Offline connector updates.
- Manual credential rotation runbook.
- Strict export review.
- Signed release artifacts.

## Production Readiness Checklist

- API keys can be created, rotated, and revoked.
- Every key has an owner.
- App scopes are documented.
- Read and write tools are separately governed.
- Approval is required for high-risk operations.
- Tool-call audit logs are queryable.
- Platform access logs cover authentication and rate-limit denials.
- Search results are permission-filtered.
- Secrets are redacted from logs.
- Incident response has a disable-all-connectors path.
- Deployment has backup, restore, and upgrade runbooks.
