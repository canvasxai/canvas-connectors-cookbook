# Example Roadmap

This page records the research behind the cookbook example set. The recommended
examples are now implemented in OpenAI SDK and raw HTTP flavors. The remaining
later examples are intentionally parked until the public MCP schema exposes the
needed source filters directly.

## Research Inputs

The starter cookbook recipe finds a Linear issue with Connectors, reads the full
indexed issue, summarizes it, and posts to Slack.

The current public MCP surface is read-oriented:

- `sketch_search`
- `sketch_search_entities`
- `sketch_get_entity_context`
- `sketch_get_file_content`

The strongest public source filters for runnable examples today are:

- `google_drive`
- `clickup`
- `linear`
- `notion`
- `fireflies`
- `conversation`
- `local`

The broader Sketch connector implementation also includes Google Calendar,
Gmail, Outlook, Microsoft Teams, and Zoho CRM. Those are useful inspiration, but
examples that depend on explicit source filters for those connectors should wait
until the public MCP tool schema and docs expose them directly.

## Selection Criteria

Good cookbook examples should:

- Use one clear task that can be run from a single command.
- Start with Connectors reads, then use the destination app API directly for any
  write.
- Need only environment variables and API keys; no product-specific fixture data.
- Teach a reusable MCP pattern such as recency search, entity context, full file
  reads, or source filtering.
- Include a no-write or dry-run mode when the destination action is risky.

## Implemented Examples

| Priority | Recipe | Commands | Connectors Read Pattern | Destination |
| --- | --- | --- | --- | --- |
| 1 | Project brief to Slack | `pnpm openai:project-brief`, `pnpm http:project-brief` | `sketch_search_entities` then `sketch_get_entity_context` | Slack Web API |
| 2 | Latest meeting recap to Slack | `pnpm openai:meeting-recap`, `pnpm http:meeting-recap` | `sketch_search` with `kind: "meeting"`, `sortBy: "recency"` | Slack Web API |
| 3 | PRD to Linear issue drafts | `pnpm openai:prd-to-linear`, `pnpm http:prd-to-linear` | `sketch_search` on Drive or Notion docs, then `sketch_get_file_content` | stdout or Linear API |
| 4 | Stale ClickUp task reminders | `pnpm openai:clickup-reminders`, `pnpm http:clickup-reminders` | `sketch_search` with `source: "clickup"`, `kind: "task"`, date filters | Slack Web API |
| 5 | Linear release-risk digest | `pnpm openai:linear-risk-digest`, `pnpm http:linear-risk-digest` | `sketch_search` over Linear tasks and projects | Slack Web API |

Default aliases such as `pnpm project-brief` point to the OpenAI SDK versions.

## Recipe Notes

### Project Brief To Slack

Use this when a team wants a short briefing before a customer call, project
review, or launch meeting.

Suggested command:

```bash
pnpm project-brief
```

Suggested environment:

```bash
BRIEF_ENTITY_QUERY="Acme rollout"
BRIEF_DESTINATION_LABEL="#customer-updates"
SLACK_BOT_TOKEN=replace-with-slack-bot-token
SLACK_CHANNEL_ID=C0123456789
```

Implementation:

The OpenAI SDK version lets the model call the entity tools directly. The raw
HTTP version calls `sketch_search_entities`, parses the first entity ID, calls
`sketch_get_entity_context`, summarizes the context with OpenAI, and posts to
Slack.

Why it belongs in the cookbook:

- It uses the entity tools that the first Linear-to-Slack recipe does not cover.
- It works across connected sources instead of hard-coding one app.
- It maps directly to common workflows: customer prep, launch prep, escalation
  review, and weekly project status.

### Latest Meeting Recap To Slack

Use this when a team wants a channel recap from the latest indexed meeting.

Suggested command:

```bash
pnpm meeting-recap
```

Suggested environment:

```bash
MEETING_QUERY="OAuth callback"
MEETING_ENTITY_QUERY="Acme"
MEETING_LOOKBACK_DAYS=14
SLACK_BOT_TOKEN=replace-with-slack-bot-token
SLACK_CHANNEL_ID=C0123456789
```

Implementation:

The OpenAI SDK version lets the model resolve the optional entity, search recent
meetings, and read the transcript. The raw HTTP version performs those MCP calls
explicitly and asks OpenAI to produce the Slack recap.

Why it belongs in the cookbook:

- It demonstrates the recency pattern documented in the MCP search tool.
- It is useful with a single Fireflies connector and a Slack bot token.
- It provides a natural follow-up path to ClickUp or Linear task creation later.

### PRD To Linear Issue Drafts

Use this when product or engineering wants to turn a spec into implementable
work.

Suggested command:

```bash
pnpm prd-to-linear
```

Suggested environment:

```bash
PRD_QUERY="billing export PRD"
PRD_SOURCE=google_drive
LINEAR_TEAM_KEY=ENG
LINEAR_API_KEY=replace-with-linear-api-key
DRY_RUN=true
```

Implementation:

Both versions produce a strict JSON array of issue drafts. `DRY_RUN=true` prints
the drafts. `DRY_RUN=false` resolves `LINEAR_TEAM_KEY` through the Linear GraphQL
API and creates issues with `LINEAR_API_KEY`.

Why it belongs in the cookbook:

- It shows the document-to-workflow pattern.
- It can be safe by default because dry-run output is useful on its own.
- It pairs naturally with both Drive and Notion connectors.

### Stale ClickUp Task Reminders

Use this when operations or project leads want a weekly reminder of tasks that
need attention.

Suggested command:

```bash
pnpm clickup-reminders
```

Suggested environment:

```bash
CLICKUP_TASK_QUERY="blocked OR overdue OR waiting"
CLICKUP_BEFORE=2026-06-01
SLACK_BOT_TOKEN=replace-with-slack-bot-token
SLACK_CHANNEL_ID=C0123456789
```

Implementation:

The OpenAI SDK version lets the model search and read details as needed. The raw
HTTP version searches ClickUp tasks, reads the top matches, summarizes them, and
posts one Slack digest.

Why it belongs in the cookbook:

- It demonstrates source filtering plus task-kind filtering.
- It is a practical recurring-workflow candidate.
- It avoids write permissions to ClickUp while still creating operational value.

### Linear Release-Risk Digest

Use this when an engineering lead wants a release or milestone risk summary.

Suggested command:

```bash
pnpm linear-risk-digest
```

Suggested environment:

```bash
LINEAR_RELEASE_QUERY="mobile v2"
LINEAR_LOOKBACK_DAYS=30
SLACK_BOT_TOKEN=replace-with-slack-bot-token
SLACK_CHANNEL_ID=C0123456789
```

Implementation:

Both versions search Linear issues with `kind: "task"` and Linear projects with
`kind: "doc"`, read the most relevant items, and produce a Slack digest.

Why it belongs in the cookbook:

- It reuses the current Linear setup but expands beyond one issue.
- It is easier to add than new destination APIs.
- It gives the README a second Linear example without changing the public MCP
  assumptions.

## Later Examples

These are useful but should wait until the public tool docs expose the needed
source filters, or until the example intentionally avoids source-specific
filtering.

| Recipe | Inspired Connector | Why Wait |
| --- | --- | --- |
| Calendar meeting prep brief | Google Calendar | Calendar events are indexed by Sketch, but the public source filter list does not yet include `google_calendar`. |
| Customer email thread summary | Gmail or Outlook | Email messages are indexed, but explicit public source filters for `gmail` and `outlook` are not documented yet. |
| Teams transcript to task draft | Microsoft Teams | Teams transcript indexing exists in Sketch, but public meeting-kind docs currently describe Fireflies. |
| CRM account brief | Zoho CRM | CRM account, contact, deal, and activity sync exists in Sketch, but public source filtering should expose `zoho_crm` first. |
| Missing integration connection helper | Integration provider tools | Better as a Sketch product workflow example than a Connectors read cookbook recipe. |

## Implementation Shape

When adding a recipe, keep the current cookbook structure:

```text
examples/<stack>/<recipe-name>.ts
```

The implemented candidate recipes use the OpenAI SDK and raw HTTP stacks. Add
Claude Agent SDK and LangChain versions later if a recipe needs parity with the
starter Linear-to-Slack example.

Each recipe should include:

- A script in `package.json`.
- Example environment variables in `.env.example`.
- A README section with prerequisites and run command.
- A short note about which Connectors tools it demonstrates.
- A safe default for writes, either Slack-only posting or `DRY_RUN=true`.

## Remaining Work

1. Promote the strongest new recipe to Claude Agent SDK and LangChain if users
   need stack parity.
2. Revisit later examples after public source filters include Calendar, Gmail,
   Outlook, Teams, and Zoho CRM.
