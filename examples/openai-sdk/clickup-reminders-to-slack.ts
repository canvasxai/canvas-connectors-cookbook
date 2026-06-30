import "dotenv/config";
import { intEnv, optionalEnv } from "../shared/env.js";
import { completeWithOpenAiMcp } from "../shared/openai.js";
import { postSlackMessage } from "../shared/slack.js";

const query = optionalEnv("CLICKUP_TASK_QUERY") ?? "blocked OR overdue OR waiting";
const after = optionalEnv("CLICKUP_AFTER");
const before = optionalEnv("CLICKUP_BEFORE");
const limit = intEnv("CLICKUP_LIMIT", 10);

const reminder = await completeWithOpenAiMcp(
  `Create a Slack digest for ClickUp tasks that need attention.

Use sketch_search with:
- source "clickup"
- kind "task"
- query "${query}"
- limit ${limit}
${after ? `- after "${after}"` : ""}
${before ? `- before "${before}"` : ""}

Read full task content with sketch_get_file_content when snippets are not enough.
Return only the Slack message. Keep it under 220 words, group by owner or blocker when possible, and include task links.`,
  ["sketch_search", "sketch_get_file_content"],
  "ClickUp reminder digest",
);

await postSlackMessage(reminder);

