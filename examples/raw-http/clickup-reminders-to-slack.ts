import "dotenv/config";
import { intEnv, optionalEnv } from "../shared/env.js";
import { searchMcp, topFileContentsFromSearchText } from "../shared/mcp.js";
import { completeWithOpenAI } from "../shared/openai.js";
import { postSlackMessage } from "../shared/slack.js";
import { truncateForPrompt } from "../shared/text.js";

const query = optionalEnv("CLICKUP_TASK_QUERY") ?? "blocked OR overdue OR waiting";
const after = optionalEnv("CLICKUP_AFTER");
const before = optionalEnv("CLICKUP_BEFORE");
const limit = intEnv("CLICKUP_LIMIT", 10);
const readLimit = intEnv("CLICKUP_READ_LIMIT", 3);

const searchText = await searchMcp({
  query,
  source: "clickup",
  kind: "task",
  limit,
  ...(after ? { after } : {}),
  ...(before ? { before } : {}),
});
const taskDetails = await topFileContentsFromSearchText(searchText, readLimit);

const reminder = await completeWithOpenAI(
  `Create a Slack digest for ClickUp tasks that need attention.

Keep it under 220 words, group by owner or blocker when possible, and include task links.

Search results:
${truncateForPrompt(searchText, 12_000)}

Full task details:
${truncateForPrompt(taskDetails.join("\n\n---\n\n"))}`,
  "ClickUp reminder digest",
);

await postSlackMessage(reminder);

