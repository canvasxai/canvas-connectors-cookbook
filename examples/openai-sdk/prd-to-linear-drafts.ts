import "dotenv/config";
import { env, intEnv, optionalEnv } from "../shared/env.js";
import { createOrPrintLinearIssueDrafts, issueDraftsFromText } from "../shared/linear.js";
import { completeWithOpenAiMcp } from "../shared/openai.js";

const prdQuery = env("PRD_QUERY");
const source = optionalEnv("PRD_SOURCE") ?? "google_drive";
if (!["google_drive", "notion"].includes(source)) {
  throw new Error('PRD_SOURCE must be "google_drive" or "notion"');
}
const maxIssues = intEnv("PRD_MAX_ISSUES", 5);

const draftJson = await completeWithOpenAiMcp(
  `Find the PRD or spec matching "${prdQuery}" through Canvas Connectors.

Use sketch_search with source "${source}", kind "doc", and limit 1. Read the full document with sketch_get_file_content.

Return only a JSON array of up to ${maxIssues} Linear issue drafts. Each item must have exactly:
- "title": short imperative issue title
- "description": Markdown with context, requirements, acceptance criteria, and dependencies

Do not create anything. Do not include prose outside the JSON array.`,
  ["sketch_search", "sketch_get_file_content"],
  "Linear issue draft JSON",
);

await createOrPrintLinearIssueDrafts(issueDraftsFromText(draftJson));

