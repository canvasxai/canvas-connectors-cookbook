# Canvas Connectors Cookbook

Runnable examples for building agents with Canvas Connectors.

The starter recipe reads a Linear issue through the Canvas Connectors MCP server, summarizes it, and posts the summary to Slack. It ships in four flavors so teams can start from the stack they already use:

- Claude Agent SDK
- OpenAI SDK
- LangChain
- Raw HTTP with no agent framework

The cookbook also includes five additional workflow recipes in OpenAI SDK and raw HTTP flavors:

- Project brief to Slack from entity context.
- Latest meeting recap to Slack from recency search.
- PRD or spec to Linear issue drafts.
- Stale ClickUp task reminders to Slack.
- Linear release-risk digest to Slack.

## Docs Included

- [Developer Guide](docs/developer-guide.md): sign-up, API keys, MCP client setup, tool reference, app integrations, SDK guidance, and first calls.
- [How Connectors Works](docs/how-connectors-works.md): approval, execution, result, and audit-log flow with diagrams.
- [Security And Deployment](docs/security-and-deployment.md): permissions, audit behavior, data handling, sandbox, cloud, and air-gapped deployment options.
- [SDK Notes](docs/sdk-notes.md): stack-specific implementation notes for Claude Agent SDK, OpenAI SDK, LangChain, and raw HTTP.
- [Example Roadmap](docs/example-roadmap.md): researched recipe candidates for the next cookbook examples.

## Recipes

| Recipe | Default Command | What It Demonstrates |
| --- | --- | --- |
| Linear issue to Slack | `pnpm openai` | Remote MCP with `sketch_search` and `sketch_get_file_content`. |
| Project brief to Slack | `pnpm project-brief` | Entity lookup with `sketch_search_entities` and `sketch_get_entity_context`. |
| Latest meeting recap to Slack | `pnpm meeting-recap` | Recency search with `kind: "meeting"` and full transcript reads. |
| PRD to Linear issue drafts | `pnpm prd-to-linear` | Document search plus safe-by-default Linear draft creation. |
| ClickUp reminders to Slack | `pnpm clickup-reminders` | Source and task-kind filtering for operational digests. |
| Linear release-risk digest | `pnpm linear-risk-digest` | Multi-search risk synthesis across Linear issues and projects. |

The Connectors MCP server provides the indexed source context. The examples use destination app APIs directly for writes, such as Slack posts or optional Linear issue creation, so the recipes work with the public read-oriented MCP surface available today.

## Prerequisites

- Node.js 20 or newer
- pnpm
- A Canvas Connectors MCP URL
- A Canvas Connectors API key
- A synced Linear connector with at least one issue indexed
- Optional synced connectors for the additional recipes: Fireflies, Google Drive, Notion, and ClickUp
- A Slack bot token with `chat:write`
- A Slack channel ID where the bot is a member
- A Linear API key and team key only when `DRY_RUN=false` for the PRD-to-Linear recipe
- An Anthropic API key for the Claude Agent SDK example
- An OpenAI API key for the OpenAI SDK, LangChain, and raw HTTP examples

## Setup

```bash
pnpm install
cp .env.example .env
```

Edit `.env`:

```bash
CONNECTORS_MCP_URL=https://your-connectors-host.example.com/mcp
CONNECTORS_API_KEY=replace-with-connectors-api-key

LINEAR_ISSUE_QUERY=ENG-123
SLACK_BOT_TOKEN=replace-with-slack-bot-token
SLACK_CHANNEL_ID=C0123456789

ANTHROPIC_API_KEY=replace-with-anthropic-api-key
OPENAI_API_KEY=replace-with-openai-api-key
OPENAI_MODEL=replace-with-openai-responses-model
```

`LINEAR_ISSUE_QUERY` can be a Linear issue key, title fragment, project name, or any search phrase that should find the issue.
Set `OPENAI_MODEL` to any model enabled for the OpenAI Responses API in your account.
See [.env.example](.env.example) for recipe-specific variables such as `BRIEF_ENTITY_QUERY`, `MEETING_QUERY`, `PRD_QUERY`, `CLICKUP_TASK_QUERY`, and `LINEAR_RELEASE_QUERY`.

## Run The Claude Agent SDK Version

```bash
pnpm claude
```

This version lets Claude use the Connectors MCP tools directly, then posts Claude's final summary to Slack.

## Run The OpenAI SDK Version

```bash
pnpm openai
```

This version uses the OpenAI Responses API with Connectors configured as a remote MCP tool, then posts the model's final summary to Slack.

## Run The LangChain Version

```bash
pnpm langchain
```

This version loads Connectors tools with `@langchain/mcp-adapters`, gives them to a LangChain agent, then posts the final summary to Slack.

## Run The Raw HTTP Version

```bash
pnpm http
```

This version uses only `fetch`: MCP JSON-RPC calls for Linear context, OpenAI's HTTP API for summarization, and Slack's HTTP API for posting.

Every additional recipe has both OpenAI SDK and raw HTTP commands:

```bash
pnpm openai:project-brief
pnpm http:project-brief
pnpm openai:meeting-recap
pnpm http:meeting-recap
pnpm openai:prd-to-linear
pnpm http:prd-to-linear
pnpm openai:clickup-reminders
pnpm http:clickup-reminders
pnpm openai:linear-risk-digest
pnpm http:linear-risk-digest
```

For Slack recipes, set `SLACK_DRY_RUN=true` to print the message instead of posting. For PRD-to-Linear, `DRY_RUN=true` is the default and prints draft issues as JSON; set `DRY_RUN=false` plus `LINEAR_API_KEY` and `LINEAR_TEAM_KEY` to create issues.

## Files

```text
examples/
  shared/
    env.ts
    linear.ts
    mcp.ts
    openai.ts
    slack.ts
    text.ts
  claude-agent-sdk/linear-to-slack.ts
  openai-sdk/linear-to-slack.ts
  openai-sdk/project-brief-to-slack.ts
  openai-sdk/meeting-recap-to-slack.ts
  openai-sdk/prd-to-linear-drafts.ts
  openai-sdk/clickup-reminders-to-slack.ts
  openai-sdk/linear-risk-digest-to-slack.ts
  langchain/linear-to-slack.ts
  raw-http/linear-to-slack.ts
  raw-http/project-brief-to-slack.ts
  raw-http/meeting-recap-to-slack.ts
  raw-http/prd-to-linear-drafts.ts
  raw-http/clickup-reminders-to-slack.ts
  raw-http/linear-risk-digest-to-slack.ts
docs/
  developer-guide.md
  how-connectors-works.md
  security-and-deployment.md
  sdk-notes.md
  example-roadmap.md
```

The starter files remain intentionally small. The newer recipes share a few helpers so the examples handle MCP responses, dry-run modes, and destination API errors consistently.

## Troubleshooting

### `No Linear issue found`

Make sure Linear is connected and synced in Canvas Connectors, then set `LINEAR_ISSUE_QUERY` to a known issue key or title.

### `Slack API error: not_in_channel`

Invite your Slack bot to the destination channel.

### `401` from Connectors

Check `CONNECTORS_MCP_URL` and `CONNECTORS_API_KEY`. The API key should be a personal access token or OAuth access token accepted by your Connectors MCP server.

### OpenAI asks for MCP approval

These examples set `require_approval: "never"` to keep the demo one command. For production workflows, require approval for write actions or sensitive data flows.

## Production Notes

- Scope Connectors API keys to the user or service account running the workflow.
- Keep Slack bot tokens in a secret manager.
- Log tool-call metadata, not issue content or Slack message bodies.
- For recurring workflows, move the issue query and destination channel into configuration.
