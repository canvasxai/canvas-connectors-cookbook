# Canvas Connectors Cookbook

Runnable examples for building agents with Canvas Connectors.

The first recipe reads a Linear issue through the Canvas Connectors MCP server, summarizes it, and posts the summary to Slack. It ships in four flavors so teams can start from the stack they already use:

- Claude Agent SDK
- OpenAI SDK
- LangChain
- Raw HTTP with no agent framework

## Docs Included

- [Developer Guide](docs/developer-guide.md): sign-up, API keys, MCP client setup, tool reference, app integrations, SDK guidance, and first calls.
- [How Connectors Works](docs/how-connectors-works.md): approval, execution, result, and audit-log flow with diagrams.
- [Security And Deployment](docs/security-and-deployment.md): permissions, audit behavior, data handling, sandbox, cloud, and air-gapped deployment options.
- [SDK Notes](docs/sdk-notes.md): stack-specific implementation notes for Claude Agent SDK, OpenAI SDK, LangChain, and raw HTTP.

## What This Example Does

1. Uses Canvas Connectors MCP to find a Linear issue.
2. Reads the indexed issue content.
3. Summarizes the issue for a Slack audience.
4. Posts the summary to a Slack channel.

The Connectors MCP server provides the Linear context. The examples use the Slack Web API directly for the final post so the recipe works with the public MCP surface available today.

## Prerequisites

- Node.js 20 or newer
- pnpm
- A Canvas Connectors MCP URL
- A Canvas Connectors API key
- A synced Linear connector with at least one issue indexed
- A Slack bot token with `chat:write`
- A Slack channel ID where the bot is a member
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

## Files

```text
examples/
  claude-agent-sdk/linear-to-slack.ts
  openai-sdk/linear-to-slack.ts
  langchain/linear-to-slack.ts
  raw-http/linear-to-slack.ts
docs/
  developer-guide.md
  how-connectors-works.md
  security-and-deployment.md
  sdk-notes.md
```

Each file is intentionally small enough to copy into your own project.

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
