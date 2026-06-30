# How Connectors Works

This page explains one request from agent intent to app result. It is written for a tech lead, security reviewer, or platform owner who needs to understand the control points before approving adoption.

## One-Sentence Version

An agent asks to use an app, Connectors checks the request against policy, pauses for approval when needed, performs the real app call, returns the result, and records the executed call in the audit log.

## End-To-End Flow

```mermaid
sequenceDiagram
  participant Agent as "Agent"
  participant MCP as "Connectors MCP"
  participant Policy as "Permissions"
  participant Human as "Human approval"
  participant App as "Connected app"
  participant Audit as "Audit log"

  Agent->>MCP: "Request a connector tool"
  MCP->>Policy: "Check actor, app, tool, and scope"
  alt "Allowed without approval"
    Policy-->>MCP: "Allow"
  else "Risky but approvable"
    Policy->>Human: "Ask for approval"
    Human-->>Policy: "Approve or deny"
  else "Not allowed"
    Policy-->>MCP: "Deny"
    MCP->>Audit: "Record denial when it reaches policy"
    MCP-->>Agent: "Denied"
  end
  MCP->>App: "Call app with governed credentials"
  App-->>MCP: "Return app result"
  MCP->>Audit: "Record executed tool call"
  MCP-->>Agent: "Return result"
```

Caption: Connectors is the policy and execution layer between the agent and app credentials.

## Step 1: The Agent Decides To Use A Tool

```mermaid
flowchart LR
  A["User asks a question"] --> B["Agent reasons over the task"]
  B --> C["Agent selects a connector tool"]
  C --> D["Tool request enters Connectors"]
```

Caption: The agent does not receive raw app credentials. It receives tools that represent governed app capabilities.

Example:

```text
User: Summarize Linear ENG-123 and post it to Slack.
Agent: I need Linear issue context, then I need to send a Slack message.
```

In the cookbook, Linear context comes through the Connectors MCP server. Slack posting is done through the Slack Web API so the example works against the current read-oriented public MCP surface.

## Step 2: Connectors Checks Permissions

```mermaid
flowchart TB
  A["Tool request"] --> B["Identify actor"]
  B --> C["Check app connection"]
  C --> D["Check tool policy"]
  D --> E["Check data scope"]
  E --> F{"Allowed?"}
  F -->|"Yes"| G["Continue"]
  F -->|"Needs approval"| H["Pause for approval"]
  F -->|"No"| I["Deny"]
```

Caption: Permission checks should use the requesting actor, app connection, tool name, requested data scope, and deployment policy.

The policy layer should answer:

- Who is asking?
- Which app is being used?
- Which account or credential will be used?
- Is this a read, write, export, deletion, or permission change?
- Is the requested data inside the actor's allowed scope?
- Does this operation need human approval?

## Step 3: Risky Actions Pause For Approval

```mermaid
flowchart LR
  A["Potentially risky request"] --> B["Approval prompt"]
  B --> C{"Reviewer decision"}
  C -->|"Approve"| D["Execute"]
  C -->|"Deny"| E["Stop"]
```

Caption: Approval is reserved for operations where the cost of a wrong action is high.

Typical approval triggers:

- Sending external messages.
- Posting to high-visibility channels.
- Creating, updating, or deleting customer records.
- Changing permissions.
- Exporting sensitive data.
- Running bulk updates.

Approval prompts should show the actor, app, action, target, and proposed content or payload.

## Step 4: Connectors Calls The App

```mermaid
flowchart LR
  A["Approved connector request"] --> B["Credential lookup"]
  B --> C["App API call"]
  C --> D["Normalize result"]
  D --> E["Return tool result"]
```

Caption: App credentials stay inside Connectors. The agent sees the result, not the secret.

Connectors should use the credential that matches the requested operating mode:

- User OAuth token for user-delegated work.
- Service account token for team-owned automation.
- API key for app-level integrations where OAuth is unavailable.
- Private network credential for self-hosted or air-gapped deployments.

## Step 5: The Result Comes Back

```mermaid
flowchart TB
  A["App response"] --> B["Connector result"]
  B --> C["Agent reads result"]
  C --> D["Agent writes final answer or next tool call"]
```

Caption: The agent receives a bounded, tool-shaped result instead of direct app API access.

Search results should include enough grounding for the agent to choose the next action:

- Title or object name.
- Source app.
- Stable internal ID.
- Provider ID when available.
- URL when available.
- Summary or snippet.

When the agent needs more context, it should call a full-content read tool such as `sketch_get_file_content`.

## Step 6: Audit Logging

```mermaid
flowchart LR
  A["Tool handler starts"] --> B["Run connector operation"]
  B --> C{"Success?"}
  C -->|"Yes"| D["Audit success"]
  C -->|"No"| E["Audit failure"]
  D --> F["Return result"]
  E --> G["Return error"]
```

Caption: Executed connector tool calls are recorded with identity, tool name, success, and timing metadata.

Audit records should include:

- Actor or token identity.
- Tool name.
- App or connector when available.
- Target resource when available.
- Timestamp.
- Success or failure.
- Duration.
- Approval ID when an approval was required.

Current public MCP behavior: public MCP tool handlers write audit rows for executed tool calls. Requests rejected before a tool handler runs, such as bad bearer tokens, unsupported HTTP methods, or rate limits, are better described as platform access-log events unless the deployment adds denial rows for those paths.

## Request Outcomes

| Outcome | What Happens | What The Agent Sees | What Gets Logged |
| --- | --- | --- | --- |
| Allowed read | Connectors calls the app or indexed data layer. | Search result or file content. | Successful tool call. |
| Allowed write | Connectors calls the app after policy check. | App result or confirmation. | Successful tool call, plus approval metadata if required. |
| Needs approval | Connectors pauses before execution. | Pending approval or final decision. | Approval event and final tool result. |
| Denied by policy | Connectors stops the request. | Denied response. | Denial if it reaches the policy layer. |
| Failed app call | App returns an error or times out. | Tool error. | Failed tool call. |
| Auth failure | Request never reaches the tool. | Authentication error. | Access log; optional security audit log. |

## Reviewer Checklist

- Can we identify the user or service account behind every request?
- Can we restrict which tools the agent can call?
- Can we separate reads from writes?
- Can we require approval for risky actions?
- Can we see which app credential was used?
- Can we trace successful and failed tool calls?
- Can we rotate and revoke API keys quickly?
- Can we prove that search results are permission-filtered?
- Can we deploy in the environment required by our data policy?

## Website Copy

Use this short version on the public page:

> Connectors sits between your agent and your apps. When an agent wants to use an app, Connectors checks the request against your permissions, asks for approval when the action is risky, performs the app call with governed credentials, returns the result to the agent, and records the executed call for audit.
