import "dotenv/config";
import { env, intEnv, optionalEnv } from "../shared/env.js";
import { createOrPrintLinearIssueDrafts, issueDraftsFromText } from "../shared/linear.js";
import { firstSketchId, getFileContent, searchMcp } from "../shared/mcp.js";
import { completeWithOpenAI } from "../shared/openai.js";
import { truncateForPrompt } from "../shared/text.js";

const prdQuery = env("PRD_QUERY");
const source = optionalEnv("PRD_SOURCE") ?? "google_drive";
if (!["google_drive", "notion"].includes(source)) {
  throw new Error('PRD_SOURCE must be "google_drive" or "notion"');
}
const maxIssues = intEnv("PRD_MAX_ISSUES", 5);

const searchText = await searchMcp({ query: prdQuery, source, kind: "doc", limit: 1 });
const fileId = firstSketchId(searchText, prdQuery);
const prd = await getFileContent(fileId);

const draftJson = await completeWithOpenAI(
  `Turn this PRD/spec into up to ${maxIssues} Linear issue drafts.

Return only a JSON array. Each item must have exactly:
- "title": short imperative issue title
- "description": Markdown with context, requirements, acceptance criteria, and dependencies

Search result:
${truncateForPrompt(searchText, 8_000)}

PRD/spec:
${truncateForPrompt(prd)}`,
  "Linear issue draft JSON",
);

await createOrPrintLinearIssueDrafts(issueDraftsFromText(draftJson));

