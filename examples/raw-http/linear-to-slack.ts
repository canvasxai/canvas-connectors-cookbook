import "dotenv/config";

const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}`);
  return value;
};

async function callMcp(name: string, args: Record<string, unknown>) {
  const res = await fetch(env("CONNECTORS_MCP_URL"), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("CONNECTORS_API_KEY")}`,
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
      "Mcp-Protocol-Version": "2025-03-26",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "tools/call", params: { name, arguments: args } }),
  });
  if (!res.ok) throw new Error(`MCP HTTP ${res.status}: ${await res.text()}`);
  return (await res.json()) as { result?: { content?: Array<{ type: "text"; text: string }> }; error?: unknown };
}

function extractText(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  if ("output_text" in value && typeof value.output_text === "string") return value.output_text;
  if ("text" in value && typeof value.text === "string") return value.text;
  if (Array.isArray(value)) return value.map(extractText).filter(Boolean).join("\n");
  return Object.values(value).map(extractText).filter(Boolean).join("\n");
}

const search = await callMcp("sketch_search", {
  query: env("LINEAR_ISSUE_QUERY"),
  source: "linear",
  kind: "task",
  limit: 1,
});
const searchText = search.result?.content?.map((c) => c.text).join("\n") ?? "";
const fileId = searchText.match(/sketchId:\s*(\S+)/)?.[1];
if (!fileId) throw new Error(`No Linear issue found for ${env("LINEAR_ISSUE_QUERY")}`);

const file = await callMcp("sketch_get_file_content", { fileId });
const issueText = file.result?.content?.map((c) => c.text).join("\n") ?? "";

const aiRes = await fetch("https://api.openai.com/v1/responses", {
  method: "POST",
  headers: { Authorization: `Bearer ${env("OPENAI_API_KEY")}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    model: env("OPENAI_MODEL"),
    input: `Summarize this Linear issue for Slack in under 120 words. Include title/key, status, blocker or risk, and next action.\n\n${issueText}`,
  }),
});
if (!aiRes.ok) throw new Error(`OpenAI HTTP ${aiRes.status}: ${await aiRes.text()}`);
const summary = extractText(await aiRes.json()).trim();
if (!summary) throw new Error("OpenAI returned an empty summary");

const slackRes = await fetch("https://slack.com/api/chat.postMessage", {
  method: "POST",
  headers: { Authorization: `Bearer ${env("SLACK_BOT_TOKEN")}`, "Content-Type": "application/json" },
  body: JSON.stringify({ channel: env("SLACK_CHANNEL_ID"), text: summary }),
});
const body = (await slackRes.json()) as { ok: boolean; error?: string };
if (!body.ok) throw new Error(`Slack API error: ${body.error}`);
console.log(`Posted summary to ${env("SLACK_CHANNEL_ID")}`);
