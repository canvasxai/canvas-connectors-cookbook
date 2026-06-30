import "dotenv/config";
import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { ChatOpenAI } from "@langchain/openai";
import { createAgent } from "langchain";

const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
};

const mcpClient = new MultiServerMCPClient({
  canvasConnectors: {
    transport: "http",
    url: env("CONNECTORS_MCP_URL"),
    headers: { Authorization: `Bearer ${env("CONNECTORS_API_KEY")}` },
  },
});

const tools = await mcpClient.getTools();
const agent = createAgent({
  model: new ChatOpenAI({ model: env("OPENAI_MODEL") }),
  tools,
});

const result = await agent.invoke({
  messages: [
    {
      role: "user",
      content: `Find the Linear issue matching "${env("LINEAR_ISSUE_QUERY")}" and summarize it for Slack in under 120 words. Include title/key, status, blocker or risk, and next action.`,
    },
  ],
});

const last = result.messages.at(-1);
const summary = typeof last?.content === "string" ? last.content : JSON.stringify(last?.content ?? "");
if (!summary.trim()) throw new Error("LangChain returned an empty summary");

const slackRes = await fetch("https://slack.com/api/chat.postMessage", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${env("SLACK_BOT_TOKEN")}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ channel: env("SLACK_CHANNEL_ID"), text: summary.trim() }),
});
const body = (await slackRes.json()) as { ok: boolean; error?: string };
if (!body.ok) throw new Error(`Slack API error: ${body.error}`);
console.log(`Posted summary to ${env("SLACK_CHANNEL_ID")}`);
