import "dotenv/config";
import { env, intEnv, isoDaysAgo, optionalEnv } from "../shared/env.js";
import { completeWithOpenAiMcp } from "../shared/openai.js";
import { postSlackMessage } from "../shared/slack.js";

const releaseQuery = env("LINEAR_RELEASE_QUERY");
const after = optionalEnv("LINEAR_AFTER") ?? isoDaysAgo(intEnv("LINEAR_LOOKBACK_DAYS", 30));
const limit = intEnv("LINEAR_LIMIT", 8);

const digest = await completeWithOpenAiMcp(
  `Create a Slack-ready release risk digest for "${releaseQuery}" from Linear context in Canvas Connectors.

Use these searches:
1. sketch_search with source "linear", kind "task", query "${releaseQuery}", after "${after}", limit ${limit}.
2. sketch_search with source "linear", kind "doc", query "${releaseQuery}", after "${after}", limit 3 to catch Linear projects.
3. Read full issue or project content with sketch_get_file_content for the most relevant risky or blocked items.

Return only the Slack message under 240 words. Include risks, blockers, owners, stale threads, decisions needed, and Linear links.`,
  ["sketch_search", "sketch_get_file_content"],
  "Linear release risk digest",
);

await postSlackMessage(digest);

