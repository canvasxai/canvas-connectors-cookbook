# Canvas Connectors Developer Guide

Canvas Connectors gives agents one governed way to use company apps. Instead of giving every agent a separate Linear, Slack, Notion, or Google Drive integration, you connect apps once, define what the agent may do, and expose those capabilities through MCP.

This guide is written for a developer going from zero to a first working call.

## Quick Start

1. Create a Canvas Connectors workspace.
2. Connect at least one app, such as Linear.
3. Create an API key or complete the OAuth MCP flow for your MCP client.
4. Add the Connectors MCP endpoint to Claude Code, Cursor, OpenAI, LangChain, or your own HTTP client.
5. Call `sketch_search` to find content.
6. Call `sketch_get_file_content` on a returned `sketchId`.

The default MCP endpoint shape is:

```text
https://<your-connectors-host>/mcp
```

## Get An API Key

For a managed workspace:

1. Open Canvas Connectors.
2. Go to settings.
3. Open API keys or developer access.
4. Create a key for your user or service account.
5. Store the key in a secret manager or local `.env` file.

For local development:

1. Start the Connectors server.
2. Create a user.
3. Generate a personal access token from the product UI or admin route used by your environment.
4. Use it as a bearer token when calling `/mcp`.

Use the token like this:

```bash
export CONNECTORS_MCP_URL="https://<your-connectors-host>/mcp"
export CONNECTORS_API_KEY="replace-with-connectors-api-key"
```

The MCP HTTP transport expects:

```text
Authorization: Bearer <CONNECTORS_API_KEY>
Accept: application/json, text/event-stream
Content-Type: application/json
Mcp-Protocol-Version: 2025-03-26
```

## First Working Call

List available tools:

```bash
curl "$CONNECTORS_MCP_URL" \
  -H "Authorization: Bearer $CONNECTORS_API_KEY" \
  -H "Accept: application/json, text/event-stream" \
  -H "Content-Type: application/json" \
  -H "Mcp-Protocol-Version: 2025-03-26" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/list"
  }'
```

Search for a Linear issue:

```bash
curl "$CONNECTORS_MCP_URL" \
  -H "Authorization: Bearer $CONNECTORS_API_KEY" \
  -H "Accept: application/json, text/event-stream" \
  -H "Content-Type: application/json" \
  -H "Mcp-Protocol-Version: 2025-03-26" \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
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
  }'
```

The response text includes a `sketchId`. Use that value with `sketch_get_file_content` to read the indexed content.

## Add Connectors To Claude Code

Add the remote MCP server:

```bash
claude mcp add --transport http canvas-connectors "$CONNECTORS_MCP_URL" \
  --header "Authorization: Bearer $CONNECTORS_API_KEY"
```

Then open Claude Code and run:

```text
/mcp
```

Confirm that `canvas-connectors` is connected and that the Connectors tools are visible.

## Add Connectors To Cursor

Create or edit `.cursor/mcp.json` in the project, or `~/.cursor/mcp.json` for a global setup:

```json
{
  "mcpServers": {
    "canvas-connectors": {
      "url": "https://<your-connectors-host>/mcp",
      "headers": {
        "Authorization": "Bearer <CONNECTORS_API_KEY>"
      }
    }
  }
}
```

Restart Cursor and ask it to list available MCP tools. If your workspace uses OAuth MCP instead of bearer tokens, add the server URL without the `Authorization` header and complete the browser authorization flow.

## Public MCP Tool Reference

The public MCP endpoint exposes four read-oriented tools today.

### `sketch_search`

Search indexed knowledge across connected apps.

Use it when:

- You need to find a Linear issue, Notion page, Google Drive doc, Fireflies meeting, ClickUp task, or indexed conversation.
- You know a title, key, project, customer, date range, or source.
- You want a `sketchId` for a later full-content read.

Arguments:

```ts
{
  query?: string;
  entityId?: string;
  entityIds?: string[];
  entityIdsMode?: "and" | "or";
  kind?: "meeting" | "doc" | "task" | "message";
  source?: "google_drive" | "clickup" | "linear" | "notion" | "fireflies" | "conversation" | "local";
  sortBy?: "relevance" | "recency";
  after?: string;
  before?: string;
  limit?: number;
}
```

Returns:

- Matching files or records as formatted text.
- `sketchId`, the internal indexed content ID.
- `providerId`, the source app's object ID when available.
- `url`, when the source app has a URL.
- A short summary or snippet.

Example:

```json
{
  "query": "billing export bug",
  "source": "linear",
  "kind": "task",
  "limit": 3
}
```

### `sketch_search_entities`

Search for known entities such as people, projects, customers, teams, or databases.

Use it when:

- The user asks about a named thing and you need to resolve aliases.
- You want to scope later search calls to an entity.
- The same name may appear in multiple systems.

Arguments:

```ts
{
  queries: string[];
  types?: string[];
}
```

Returns:

- Entity IDs.
- Canonical names.
- Source types.
- Aliases.
- Status and metadata that the caller is allowed to see.

Example:

```json
{
  "queries": ["Acme", "Acme Corp", "acme rollout"]
}
```

### `sketch_get_entity_context`

Read recent cross-source mentions for an entity.

Use it when:

- `sketch_search_entities` found the project, person, or customer.
- You need a timeline of where that entity was mentioned.
- You want context before updating a task, writing a summary, or briefing a lead.

Arguments:

```ts
{
  entityId: string;
  limit?: number;
  since?: string;
}
```

Returns:

- Entity heading.
- Entity type and status.
- Recent mentions grouped by indexed source.
- Source dates, file names, source labels, URLs, and snippets when available.

Example:

```json
{
  "entityId": "ent_123",
  "limit": 10,
  "since": "2026-06-01"
}
```

### `sketch_get_file_content`

Read full indexed content for a specific `sketchId`.

Use it when:

- `sketch_search` found the right result.
- You need the full task description, document body, message content, or meeting transcript.
- You want to ground an LLM response in source content instead of a snippet.

Arguments:

```ts
{
  fileId: string;
}
```

Returns:

- File title.
- Source label and source type.
- Provider URL when available.
- Full indexed content, truncated by server-side limits when necessary.

Example:

```json
{
  "fileId": "idx_123"
}
```

## Built-In Agent Tool Reference

Some Canvas Connectors pages describe the nine built-in agent tools available to the agent runtime. These are separate from the public `/mcp` Connectors tools above.

| Tool | Purpose | Input | Output |
| --- | --- | --- | --- |
| `Read` | Read files from the agent workspace. | File path. | File content. |
| `Write` | Create or replace a workspace file. | File path and content. | Write result. |
| `Edit` | Modify an existing file. | File path, old text, new text. | Edit result. |
| `Glob` | Find files by path pattern. | Glob pattern. | Matching paths. |
| `Grep` | Search workspace text. | Pattern and optional path. | Matching lines or files. |
| `Bash` | Run shell commands inside policy constraints. | Command string. | stdout, stderr, exit status. |
| `WebSearch` | Search the web when enabled. | Query. | Search results. |
| `WebFetch` | Read a web page when enabled. | URL and prompt. | Page-grounded answer or extract. |
| `Skill` | Load a packaged domain workflow. | Skill name or invocation. | Skill-specific result. |

The important distinction: public Connectors MCP tools expose governed app knowledge to clients. Agent runtime tools let the hosted agent operate in its workspace.

## Find And Use An App Integration

An app integration has three parts:

1. Connection: OAuth, API key, personal access token, or service account credentials.
2. Sync: indexed content pulled into Connectors so agents can search it.
3. Actions: direct app operations, if the deployment exposes write tools for that app.

Typical flow:

1. Open Connectors.
2. Search the app catalog for the app.
3. Connect the app account.
4. Grant only the scopes the agent needs.
5. Wait for the first sync to finish.
6. Test with `sketch_search`.
7. Use full app actions only when the permission policy allows them.

For the Linear-to-Slack recipe:

1. Connect Linear.
2. Confirm Linear issues are indexed.
3. Set `LINEAR_ISSUE_QUERY`.
4. Connect Slack separately for the example's final post.

The current cookbook posts to Slack through Slack's Web API so the example is runnable against the read-oriented public MCP surface.

## Permissions

Connectors should be configured so an agent can only see and do what the represented user or service account can see and do.

Core rules:

- Use user-scoped credentials for workflows acting on behalf of a person.
- Use service-account credentials for automation owned by a team.
- Keep read and write access separate.
- Require approval before risky writes.
- Prefer explicit allowlists for tools, apps, and data scopes.
- Treat search results as governed content, not public content.

For public MCP reads, search and file-content results are filtered by the authenticated user's accessible emails and indexed-source permissions.

## Audit Log

Every executed Connectors tool call should produce an audit record containing:

- Actor or token identity.
- Tool name.
- Time.
- Success or failure.
- Duration.
- Target app or resource when available.

For a production public website, say this precisely:

> Connectors records each executed connector tool call in the audit log. Denied requests are recorded when they reach the Connectors policy layer; requests rejected earlier by authentication, transport validation, or rate limits should also be captured by platform access logs.

That language matches current Connectors behavior more closely than claiming every possible HTTP request is written into the tool-call audit table.

## Deployment Options

### Sandbox

Use the sandbox for evaluation, demos, and first prototypes.

Best for:

- Trying the Linear-to-Slack cookbook.
- Testing MCP clients.
- Validating app scopes.
- Building proof-of-concept workflows.

### Your Own Cloud

Deploy Connectors in your cloud when the app must run inside your VPC, use your secrets infrastructure, or connect to private systems.

Best for:

- Internal production agents.
- Enterprise data boundaries.
- Custom logging, SIEM, and network controls.
- Private databases or apps not reachable from a managed service.

### Air-Gapped

Deploy air-gapped when the system cannot reach the public internet.

Best for:

- Regulated environments.
- Private networks.
- Local-only app connectors.
- Offline review workflows.

Plan for local model access, local package mirrors, controlled update windows, and an internal way to rotate app credentials.

## SDK Guides

### Claude Agent SDK

Use the Claude Agent SDK when you want Claude to choose and call Connectors MCP tools directly.

The cookbook example:

```bash
pnpm claude
```

Best when:

- Your team already uses Claude Code or Claude Agent SDK.
- You want direct MCP configuration in the agent runtime.
- The workflow benefits from multi-turn tool use.

### OpenAI SDK

Use the OpenAI SDK when you want the Responses API to call a remote MCP server as a hosted tool.

The cookbook example:

```bash
pnpm openai
```

Best when:

- Your team uses the OpenAI Responses API.
- You want the model to use a remote MCP server without writing your own MCP client loop.
- You want to constrain tool access with `allowed_tools`.

### LangChain

Use LangChain when the workflow already lives in a LangChain graph or agent.

The cookbook example:

```bash
pnpm langchain
```

Best when:

- You already use LangChain for orchestration.
- You want Connectors tools next to other LangChain tools.
- You need LangChain callbacks, tracing, or graph composition.

### Raw HTTP

Use raw HTTP when you want the smallest possible integration and full control over the MCP request.

The cookbook example:

```bash
pnpm http
```

Best when:

- You cannot add an agent framework.
- You are integrating from a service that already uses `fetch`.
- You want to debug the exact JSON-RPC requests.

## Production Checklist

- Store all API keys in a secret manager.
- Use separate keys for development, staging, and production.
- Give each automation a named service account.
- Restrict each key to the smallest practical set of apps and actions.
- Require approval for external messages, destructive actions, exports, and permission changes.
- Send audit logs to your SIEM or security data lake.
- Alert on repeated denials, unusual data volume, and new app connections.
- Rotate keys on a schedule and immediately after employee offboarding.
- Test with realistic app permissions before moving from sandbox to production.
