import "dotenv/config";
import { intEnv, isoDaysAgo, optionalEnv } from "../shared/env.js";
import { completeWithOpenAiMcp } from "../shared/openai.js";
import { postSlackMessage } from "../shared/slack.js";

const meetingQuery = optionalEnv("MEETING_QUERY");
const entityQuery = optionalEnv("MEETING_ENTITY_QUERY");
const after = optionalEnv("MEETING_AFTER") ?? isoDaysAgo(intEnv("MEETING_LOOKBACK_DAYS", 14));
const limit = intEnv("MEETING_LIMIT", 3);

const recap = await completeWithOpenAiMcp(
  `Find the latest indexed meeting${meetingQuery ? ` about "${meetingQuery}"` : ""}${
    entityQuery ? ` with or about "${entityQuery}"` : ""
  } through Canvas Connectors.

Use these constraints:
- If an entity query is provided, call sketch_search_entities first and use the best entityId.
- Call sketch_search with kind "meeting", sortBy "recency", limit ${limit}, and after "${after}".
- Read the best transcript with sketch_get_file_content.

Return only a Slack-ready recap under 220 words with decisions, action items, blockers, unanswered questions, and source link if available.`,
  ["sketch_search", "sketch_search_entities", "sketch_get_file_content"],
  "meeting recap",
);

await postSlackMessage(recap);

