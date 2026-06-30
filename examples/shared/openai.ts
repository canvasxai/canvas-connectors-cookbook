import OpenAI from "openai";
import { env } from "./env.js";
import { requireText } from "./text.js";

function openAiClient(): OpenAI {
  return new OpenAI({ apiKey: env("OPENAI_API_KEY") });
}

export async function completeWithOpenAI(input: string, label = "OpenAI response"): Promise<string> {
  const response = await openAiClient().responses.create({
    model: env("OPENAI_MODEL"),
    input,
  });
  return requireText(response.output_text, label);
}

export async function completeWithOpenAiMcp(input: string, allowedTools: string[], label = "OpenAI response") {
  const response = await openAiClient().responses.create({
    model: env("OPENAI_MODEL"),
    input,
    tools: [
      {
        type: "mcp",
        server_label: "canvas_connectors",
        server_url: env("CONNECTORS_MCP_URL"),
        authorization: env("CONNECTORS_API_KEY"),
        require_approval: "never",
        allowed_tools: allowedTools,
      },
    ],
  });
  return requireText(response.output_text, label);
}
