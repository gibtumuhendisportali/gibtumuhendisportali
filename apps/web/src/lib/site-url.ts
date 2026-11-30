const DEFAULT_LOCAL_URL = "http://localhost:3000";

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function getSiteUrl(): URL {
  const candidate =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    DEFAULT_LOCAL_URL;

  try {
    return new URL(normalizeOrigin(candidate));
  } catch {
    return new URL(DEFAULT_LOCAL_URL);
  }
}
