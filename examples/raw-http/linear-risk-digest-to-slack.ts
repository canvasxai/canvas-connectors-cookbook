import "dotenv/config";
import { env, intEnv, isoDaysAgo, optionalEnv } from "../shared/env.js";
import { searchMcp, topFileContentsFromSearchText } from "../shared/mcp.js";
import { completeWithOpenAI } from "../shared/openai.js";
import { postSlackMessage } from "../shared/slack.js";
import { truncateForPrompt } from "../shared/text.js";

const releaseQuery = env("LINEAR_RELEASE_QUERY");
const after = optionalEnv("LINEAR_AFTER") ?? isoDaysAgo(intEnv("LINEAR_LOOKBACK_DAYS", 30));
const limit = intEnv("LINEAR_LIMIT", 8);
const readLimit = intEnv("LINEAR_READ_LIMIT", 4);

const issueSearch = await searchMcp({
  query: releaseQuery,
  source: "linear",
  kind: "task",
  after,
  limit,
});
const projectSearch = await searchMcp({
  query: releaseQuery,
  source: "linear",
  kind: "doc",
  after,
  limit: 3,
});
const details = await topFileContentsFromSearchText(`${issueSearch}\n${projectSearch}`, readLimit);

const digest = await completeWithOpenAI(
  `Create a Slack-ready release risk digest under 240 words. Include risks, blockers, owners, stale threads, decisions needed, and Linear links.

Linear issue search:
${truncateForPrompt(issueSearch, 12_000)}

Linear project search:
${truncateForPrompt(projectSearch, 8_000)}

Full details:
${truncateForPrompt(details.join("\n\n---\n\n"))}`,
  "Linear release risk digest",
);

await postSlackMessage(digest);

