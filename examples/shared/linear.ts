import { boolEnv, env } from "./env.js";
import { extractJsonArray } from "./text.js";

export interface LinearIssueDraft {
  title: string;
  description: string;
}

interface LinearGraphqlResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

function asIssueDraft(value: unknown, index: number): LinearIssueDraft {
  if (!value || typeof value !== "object") {
    throw new Error(`Issue draft ${index + 1} must be an object`);
  }
  const title = "title" in value && typeof value.title === "string" ? value.title.trim() : "";
  const description =
    "description" in value && typeof value.description === "string" ? value.description.trim() : "";
  if (!title) throw new Error(`Issue draft ${index + 1} is missing title`);
  if (!description) throw new Error(`Issue draft ${index + 1} is missing description`);
  return { title, description };
}

export function issueDraftsFromText(text: string): LinearIssueDraft[] {
  const drafts = extractJsonArray(text).map(asIssueDraft);
  if (drafts.length === 0) throw new Error("Model returned zero Linear issue drafts");
  return drafts;
}

async function linearGraphql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch("https://api.linear.app/graphql", {
    method: "POST",
    headers: {
      Authorization: env("LINEAR_API_KEY"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });
  const body = (await res.json()) as LinearGraphqlResponse<T>;
  if (!res.ok || body.errors?.length) {
    const message = body.errors?.map((error) => error.message).join("; ") || `HTTP ${res.status}`;
    throw new Error(`Linear API error: ${message}`);
  }
  if (!body.data) throw new Error("Linear API returned no data");
  return body.data;
}

async function getLinearTeamId(teamKey: string): Promise<string> {
  const data = await linearGraphql<{
    teams: { nodes: Array<{ id: string; key: string; name: string }> };
  }>(
    `query TeamByKey($key: String!) {
      teams(filter: { key: { eq: $key } }, first: 1) {
        nodes { id key name }
      }
    }`,
    { key: teamKey },
  );
  const team = data.teams.nodes[0];
  if (!team) throw new Error(`No Linear team found for LINEAR_TEAM_KEY=${teamKey}`);
  return team.id;
}

async function createLinearIssue(teamId: string, draft: LinearIssueDraft) {
  const data = await linearGraphql<{
    issueCreate: { success: boolean; issue?: { identifier: string; title: string; url: string } };
  }>(
    `mutation CreateIssue($input: IssueCreateInput!) {
      issueCreate(input: $input) {
        success
        issue { identifier title url }
      }
    }`,
    { input: { teamId, title: draft.title, description: draft.description } },
  );
  if (!data.issueCreate.success || !data.issueCreate.issue) {
    throw new Error(`Linear did not create issue "${draft.title}"`);
  }
  return data.issueCreate.issue;
}

export async function createOrPrintLinearIssueDrafts(drafts: LinearIssueDraft[]): Promise<void> {
  if (boolEnv("DRY_RUN", true)) {
    console.log("DRY_RUN=true; generated Linear issue drafts:");
    console.log(JSON.stringify(drafts, null, 2));
    return;
  }

  const teamId = await getLinearTeamId(env("LINEAR_TEAM_KEY"));
  for (const draft of drafts) {
    const issue = await createLinearIssue(teamId, draft);
    console.log(`Created ${issue.identifier}: ${issue.title} (${issue.url})`);
  }
}

