import "dotenv/config";
import { env, intEnv, isoDaysAgo, listEnv, optionalEnv } from "../shared/env.js";
import { completeWithOpenAiMcp } from "../shared/openai.js";
import { postSlackMessage } from "../shared/slack.js";

const entityQuery = env("BRIEF_ENTITY_QUERY");
const aliases = listEnv("BRIEF_ENTITY_ALIASES");
const since = optionalEnv("BRIEF_SINCE") ?? isoDaysAgo(intEnv("BRIEF_LOOKBACK_DAYS", 30));
const limit = intEnv("BRIEF_CONTEXT_LIMIT", 20);
const destinationLabel = optionalEnv("BRIEF_DESTINATION_LABEL") ?? env("SLACK_CHANNEL_ID");

const brief = await completeWithOpenAiMcp(
  `Create a Slack-ready project or account brief for "${entityQuery}".

Use Canvas Connectors only through these steps:
1. Call sketch_search_entities with queries ${JSON.stringify([entityQuery, ...aliases])}.
2. Pick the best matching entity. If several are plausible, choose the one with the strongest name/status match.
3. Call sketch_get_entity_context with that entityId, limit ${limit}, and since "${since}".

Return only the final Slack message for ${destinationLabel}. Keep it under 220 words and include:
- current status
- recent decisions or signals
- open risks or blockers
- owners or teams mentioned
- source links when the context includes URLs`,
  ["sketch_search_entities", "sketch_get_entity_context"],
  "project brief",
);

await postSlackMessage(brief);

