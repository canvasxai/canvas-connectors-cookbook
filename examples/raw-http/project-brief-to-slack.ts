import "dotenv/config";
import { env, intEnv, isoDaysAgo, listEnv, optionalEnv } from "../shared/env.js";
import { firstEntityId, getEntityContext, searchEntities } from "../shared/mcp.js";
import { completeWithOpenAI } from "../shared/openai.js";
import { postSlackMessage } from "../shared/slack.js";
import { truncateForPrompt } from "../shared/text.js";

const entityQuery = env("BRIEF_ENTITY_QUERY");
const aliases = listEnv("BRIEF_ENTITY_ALIASES");
const since = optionalEnv("BRIEF_SINCE") ?? isoDaysAgo(intEnv("BRIEF_LOOKBACK_DAYS", 30));
const limit = intEnv("BRIEF_CONTEXT_LIMIT", 20);
const destinationLabel = optionalEnv("BRIEF_DESTINATION_LABEL") ?? env("SLACK_CHANNEL_ID");

const entityResults = await searchEntities([entityQuery, ...aliases]);
const entityId = firstEntityId(entityResults, entityQuery);
const context = await getEntityContext(entityId, { since, limit });

const brief = await completeWithOpenAI(
  `Write a Slack-ready project or account brief for ${destinationLabel}.

Use the entity context below. Keep the brief under 220 words and include current status, recent decisions or signals, open risks or blockers, owners or teams mentioned, and source links when present.

Entity search results:
${truncateForPrompt(entityResults, 8_000)}

Entity context:
${truncateForPrompt(context)}`,
  "project brief",
);

await postSlackMessage(brief);

