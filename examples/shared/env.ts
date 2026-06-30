export function env(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

export function optionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function intEnv(name: string, fallback: number): number {
  const raw = optionalEnv(name);
  if (!raw) return fallback;
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value)) throw new Error(`${name} must be an integer`);
  return value;
}

export function boolEnv(name: string, fallback: boolean): boolean {
  const raw = optionalEnv(name);
  if (!raw) return fallback;
  if (["1", "true", "yes", "y"].includes(raw.toLowerCase())) return true;
  if (["0", "false", "no", "n"].includes(raw.toLowerCase())) return false;
  throw new Error(`${name} must be true or false`);
}

export function listEnv(name: string): string[] {
  return (optionalEnv(name) ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

export function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString();
}

