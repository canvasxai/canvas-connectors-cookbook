# SDK Notes

The starter Linear-to-Slack workflow ships in four stacks:

1. Claude Agent SDK.
2. OpenAI SDK.
3. LangChain.
4. Raw HTTP.

All four versions do the same job: find a Linear issue through Canvas Connectors, summarize it, and post the summary to Slack.

The additional cookbook recipes currently ship in OpenAI SDK and raw HTTP stacks. The OpenAI versions show model-managed remote MCP. The raw HTTP versions show the exact JSON-RPC calls and share helpers for MCP response parsing, Slack posting, and optional Linear issue creation.

## Shared Environment

All examples use these variables:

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

Additional recipes use the variables documented in `.env.example`, such as `BRIEF_ENTITY_QUERY`, `MEETING_QUERY`, `PRD_QUERY`, `CLICKUP_TASK_QUERY`, and `LINEAR_RELEASE_QUERY`.

## Claude Agent SDK

Run:

```bash
pnpm claude
```

The Claude Agent SDK example configures Connectors as an HTTP MCP server:

```ts
mcpServers: {
  connectors: {
    type: "http",
    url: process.env.CONNECTORS_MCP_URL,
    headers: { Authorization: `Bearer ${process.env.CONNECTORS_API_KEY}` },
  },
}
```

Use this version when:

- Claude should decide when to search and when to read full file content.
- The workflow benefits from multiple tool-use turns.
- Your team already works in Claude Code or Claude Agent SDK.

Operational notes:

- Set a turn limit so the agent cannot loop indefinitely.
- Keep the prompt explicit about the expected final summary.
- Route write actions through approval when you expose write tools.
- Do not include app secrets in the prompt.

## OpenAI SDK

Run:

```bash
pnpm openai
```

The OpenAI SDK example uses the Responses API and configures Connectors as a remote MCP tool:

```ts
tools: [
  {
    type: "mcp",
    server_label: "canvas_connectors",
    server_url: process.env.CONNECTORS_MCP_URL,
    authorization: process.env.CONNECTORS_API_KEY,
    require_approval: "never",
    allowed_tools: ["sketch_search", "sketch_get_file_content"],
  },
]
```

Use this version when:

- You want the model runtime to call a remote MCP server.
- You want to constrain which Connectors tools are available.
- Your application already uses the OpenAI SDK.

Operational notes:

- Keep `allowed_tools` narrow.
- Use approval for write tools and sensitive reads.
- Keep `OPENAI_MODEL` configurable per environment.
- Treat `response.output_text` as the final user-facing text, not an audit record.

## LangChain

Run:

```bash
pnpm langchain
```

The LangChain example loads Connectors tools with `@langchain/mcp-adapters`:

```ts
const mcpClient = new MultiServerMCPClient({
  canvasConnectors: {
    transport: "http",
    url: process.env.CONNECTORS_MCP_URL,
    headers: { Authorization: `Bearer ${process.env.CONNECTORS_API_KEY}` },
  },
});

const tools = await mcpClient.getTools();
```

Use this version when:

- Connectors is one part of a larger LangChain agent or graph.
- You already use LangChain callbacks, tracing, or orchestration.
- You want to compose Connectors tools with custom application tools.

Operational notes:

- Filter the loaded tool list before passing it to the agent if you need stricter control.
- Use graph-level policy for write actions.
- Keep credentials in runtime configuration, not graph state.

## Raw HTTP

Run:

```bash
pnpm http
```

The raw HTTP example makes JSON-RPC calls directly:

```ts
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "sketch_search",
    "arguments": {
      "query": "ENG-123",
      "source": "linear",
      "kind": "task",
      "limit": 1
    }
  }
}
```

Use this version when:

- You need the smallest integration.
- You cannot add an agent framework.
- You want exact control over MCP request and response handling.

Operational notes:

- Include `Mcp-Protocol-Version`.
- Accept both `application/json` and `text/event-stream`.
- Parse tool results defensively because MCP content is an array.
- Add retries only for safe reads.

## Additional Recipes

Each additional recipe has an OpenAI SDK command and a raw HTTP command:

| Recipe | OpenAI SDK | Raw HTTP |
| --- | --- | --- |
| Project brief to Slack | `pnpm openai:project-brief` | `pnpm http:project-brief` |
| Latest meeting recap to Slack | `pnpm openai:meeting-recap` | `pnpm http:meeting-recap` |
| PRD to Linear issue drafts | `pnpm openai:prd-to-linear` | `pnpm http:prd-to-linear` |
| ClickUp reminders to Slack | `pnpm openai:clickup-reminders` | `pnpm http:clickup-reminders` |
| Linear release-risk digest | `pnpm openai:linear-risk-digest` | `pnpm http:linear-risk-digest` |

Default aliases such as `pnpm project-brief` and `pnpm meeting-recap` point to the OpenAI SDK versions.

## Choosing A Flavor

| Flavor | Best For | Main Tradeoff |
| --- | --- | --- |
| Claude Agent SDK | Claude-native agent workflows. | Requires the Claude Agent SDK runtime. |
| OpenAI SDK | Responses API apps using remote MCP. | Keep tool approvals and allowed tools explicit. |
| LangChain | Existing LangChain apps. | More orchestration surface to configure. |
| Raw HTTP | Minimal services and debugging. | You own the MCP client details. |

## Adding Another Recipe

Use this structure for future examples:

```text
examples/<stack>/<recipe-name>.ts
```

Each recipe should include:

- One clear task.
- One command to run.
- Environment variables in `.env.example`.
- No hard-coded secrets.
- A short README section.
- A path that can run against the public MCP surface.

Good next additions are the later examples in [Example Roadmap](example-roadmap.md), once the public MCP schema exposes those source filters directly.
