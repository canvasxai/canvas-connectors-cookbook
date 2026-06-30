import "dotenv/config";
import { query } from "@anthropic-ai/claude-agent-sdk";

const need = (name: string) => process.env[name] ?? missing(name);
const missing = (name: string): never => {
  throw new Error(`Missing ${name}`);
};

const prompt = `Find the Linear issue matching "${need("LINEAR_ISSUE_QUERY")}" with Canvas Connectors.
Read the full issue content if available. Return a Slack-ready summary with:
- title/key
- current status
- blocker or risk
- next action
Keep it under 120 words.`;

let summary = "";
for await (const message of query({
  prompt,
  options: {
    maxTurns: 8,
    mcpServers: {
      connectors: {
        type: "http",
        url: need("CONNECTORS_MCP_URL"),
        headers: { Authorization: `Bearer ${need("CONNECTORS_API_KEY")}` },
      },
    },
  },
})) {
  if (message.type === "assistant") {
    const content = message.message.content;
    summary += content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
  }
}

const res = await fetch("https://slack.com/api/chat.postMessage", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${need("SLACK_BOT_TOKEN")}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ channel: need("SLACK_CHANNEL_ID"), text: summary.trim() }),
});
const body = (await res.json()) as { ok: boolean; error?: string };
if (!body.ok) throw new Error(`Slack API error: ${body.error}`);
console.log(`Posted summary to ${need("SLACK_CHANNEL_ID")}`);
