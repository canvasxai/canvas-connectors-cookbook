import { env } from "./env.js";

export type McpToolName =
  | "sketch_search"
  | "sketch_search_entities"
  | "sketch_get_entity_context"
  | "sketch_get_file_content";

export interface McpTextContent {
  type: "text";
  text: string;
}

export interface McpCallResponse {
  result?: {
    content?: McpTextContent[];
  };
  error?: unknown;
}

function errorMessage(error: unknown): string {
  if (!error) return "Unknown MCP error";
  if (typeof error === "string") return error;
  if (typeof error === "object" && "message" in error && typeof error.message === "string") return error.message;
  return JSON.stringify(error);
}

function parseJsonResponse(text: string): McpCallResponse {
  return JSON.parse(text) as McpCallResponse;
}

function parseSseResponse(text: string): McpCallResponse {
  let lastMessage: McpCallResponse | null = null;
  for (const chunk of text.split(/\r?\n\r?\n/)) {
    const data = chunk
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice("data:".length).trimStart())
      .join("\n")
      .trim();
    if (!data || data === "[DONE]") continue;
    const parsed = JSON.parse(data) as McpCallResponse;
    if (parsed.result || parsed.error) lastMessage = parsed;
  }
  if (!lastMessage) throw new Error("MCP SSE response did not contain a JSON-RPC message");
  return lastMessage;
}

function parseMcpResponse(text: string, contentType: string | null): McpCallResponse {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("MCP returned an empty response");
  if (contentType?.includes("text/event-stream") || trimmed.startsWith("event:") || trimmed.startsWith("data:")) {
    return parseSseResponse(trimmed);
  }
  return parseJsonResponse(trimmed);
}

export async function callMcp(name: McpToolName, args: Record<string, unknown>): Promise<McpCallResponse> {
  const res = await fetch(env("CONNECTORS_MCP_URL"), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("CONNECTORS_API_KEY")}`,
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
      "Mcp-Protocol-Version": "2025-03-26",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });

  const text = await res.text();
  if (!res.ok) throw new Error(`MCP HTTP ${res.status}: ${text}`);

  const parsed = parseMcpResponse(text, res.headers.get("content-type"));
  if (parsed.error) throw new Error(`MCP ${name} error: ${errorMessage(parsed.error)}`);
  return parsed;
}

export function mcpText(response: McpCallResponse): string {
  return response.result?.content?.map((content) => content.text).join("\n") ?? "";
}

export async function searchMcp(args: Record<string, unknown>): Promise<string> {
  return mcpText(await callMcp("sketch_search", args));
}

export async function searchEntities(queries: string[], types?: string[]): Promise<string> {
  return mcpText(await callMcp("sketch_search_entities", { queries, ...(types ? { types } : {}) }));
}

export async function getEntityContext(entityId: string, args: { limit?: number; since?: string } = {}): Promise<string> {
  return mcpText(await callMcp("sketch_get_entity_context", { entityId, ...args }));
}

export async function getFileContent(fileId: string): Promise<string> {
  return mcpText(await callMcp("sketch_get_file_content", { fileId }));
}

export function sketchIdsFromSearchText(text: string): string[] {
  return [...text.matchAll(/sketchId:\s*(\S+)/g)].map((match) => match[1]).filter(Boolean);
}

export function firstSketchId(text: string, label: string): string {
  const id = sketchIdsFromSearchText(text)[0];
  if (!id) throw new Error(`No indexed file found for ${label}`);
  return id;
}

export function entityIdsFromText(text: string): string[] {
  try {
    const parsed = JSON.parse(text) as unknown;
    if (Array.isArray(parsed)) {
      return parsed
        .map((entry) =>
          entry && typeof entry === "object" && "id" in entry && typeof entry.id === "string" ? entry.id : null,
        )
        .filter((id): id is string => Boolean(id));
    }
  } catch {
    // Fall back to regex for unexpected text wrappers.
  }
  return [...text.matchAll(/"id"\s*:\s*"([^"]+)"/g)].map((match) => match[1]).filter(Boolean);
}

export function firstEntityId(text: string, label: string): string {
  const id = entityIdsFromText(text)[0];
  if (!id) throw new Error(`No entity found for ${label}`);
  return id;
}

export async function topFileContentsFromSearchText(text: string, limit: number): Promise<string[]> {
  const ids = sketchIdsFromSearchText(text).slice(0, limit);
  return Promise.all(ids.map((id) => getFileContent(id)));
}

