import { boolEnv, env } from "./env.js";
import { requireText } from "./text.js";

export async function postSlackMessage(text: string, channel = env("SLACK_CHANNEL_ID")): Promise<void> {
  const message = requireText(text, "Slack message");
  if (boolEnv("SLACK_DRY_RUN", false)) {
    console.log(`[dry-run] Slack message for ${channel}:\n${message}`);
    return;
  }

  const slackRes = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("SLACK_BOT_TOKEN")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ channel, text: message }),
  });
  const body = (await slackRes.json()) as { ok: boolean; error?: string };
  if (!body.ok) throw new Error(`Slack API error: ${body.error}`);
  console.log(`Posted message to ${channel}`);
}

