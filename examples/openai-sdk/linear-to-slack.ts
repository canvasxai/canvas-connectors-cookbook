import "dotenv/config";
import OpenAI from "openai";

const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
};

const openai = new OpenAI({ apiKey: env("OPENAI_API_KEY") });
const response = await openai.responses.create({
  model: env("OPENAI_MODEL"),
  input: `Find the Linear issue matching "${env("LINEAR_ISSUE_QUERY")}" through Canvas Connectors.
Read the full issue content if available. Return a Slack-ready summary under 120 words with title/key, status, blocker or risk, and next action.`,
  tools: [
    {
      type: "mcp",
      server_label: "canvas_connectors",
      server_url: env("CONNECTORS_MCP_URL"),
      authorization: env("CONNECTORS_API_KEY"),
      require_approval: "never",
      allowed_tools: ["sketch_search", "sketch_get_file_content"],
    },
  ],
});

const summary = response.output_text.trim();
if (!summary) throw new Error("OpenAI returned an empty summary");

const slackRes = await fetch("https://slack.com/api/chat.postMessage", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${env("SLACK_BOT_TOKEN")}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ channel: env("SLACK_CHANNEL_ID"), text: summary }),
});
const body = (await slackRes.json()) as { ok: boolean; error?: string };
if (!body.ok) throw new Error(`Slack API error: ${body.error}`);
console.log(`Posted summary to ${env("SLACK_CHANNEL_ID")}`);
