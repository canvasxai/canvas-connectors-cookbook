export function requireText(text: string, label: string): string {
  const trimmed = text.trim();
  if (!trimmed) throw new Error(`${label} was empty`);
  return trimmed;
}

export function truncateForPrompt(text: string, maxChars = 40_000): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n\n[Truncated to ${maxChars} characters.]`;
}

export function extractJsonArray(text: string): unknown[] {
  const trimmed = text.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(withoutFence) as unknown;
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Fall through to substring extraction.
  }

  const start = withoutFence.indexOf("[");
  const end = withoutFence.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Expected a JSON array in the model output");
  }

  const parsed = JSON.parse(withoutFence.slice(start, end + 1)) as unknown;
  if (!Array.isArray(parsed)) throw new Error("Expected a JSON array in the model output");
  return parsed;
}

