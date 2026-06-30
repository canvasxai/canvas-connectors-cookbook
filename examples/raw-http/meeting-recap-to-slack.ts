import "dotenv/config";
import { intEnv, isoDaysAgo, optionalEnv } from "../shared/env.js";
import { firstEntityId, firstSketchId, getFileContent, searchEntities, searchMcp } from "../shared/mcp.js";
import { completeWithOpenAI } from "../shared/openai.js";
import { postSlackMessage } from "../shared/slack.js";
import { truncateForPrompt } from "../shared/text.js";

const meetingQuery = optionalEnv("MEETING_QUERY") ?? "";
const entityQuery = optionalEnv("MEETING_ENTITY_QUERY");
const after = optionalEnv("MEETING_AFTER") ?? isoDaysAgo(intEnv("MEETING_LOOKBACK_DAYS", 14));
const limit = intEnv("MEETING_LIMIT", 3);

let entityIds: string[] | undefined;
let entityResults = "";
if (entityQuery) {
  entityResults = await searchEntities([entityQuery]);
  entityIds = [firstEntityId(entityResults, entityQuery)];
}

const searchText = await searchMcp({
  ...(meetingQuery ? { query: meetingQuery } : {}),
  ...(entityIds ? { entityIds } : {}),
  kind: "meeting",
  sortBy: "recency",
  after,
  limit,
});
const fileId = firstSketchId(searchText, meetingQuery || entityQuery || "latest meeting");
const transcript = await getFileContent(fileId);

const recap = await completeWithOpenAI(
  `Write a Slack-ready meeting recap under 220 words. Include decisions, action items, blockers, unanswered questions, and source link if available.

Entity results:
${truncateForPrompt(entityResults, 4_000)}

Meeting search results:
${truncateForPrompt(searchText, 8_000)}

Transcript:
${truncateForPrompt(transcript)}`,
  "meeting recap",
);

await postSlackMessage(recap);

