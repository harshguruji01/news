import path from "node:path";

export const SITE_NAME = "GuruNEWS";
export const SITE_TAGLINE = "Your World. Your News. Your Knowledge.";
export const SITE_OWNER = "HarshGuruJi";

export function getSiteUrl(): string {
  const raw =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://news.webguruji.online";
  return raw.replace(/\/+$/, "");
}

export function getDatabasePath(): string {
  if (process.env.DATABASE_PATH === ":memory:") {
    return ":memory:";
  }
  if (process.env.DATABASE_PATH) {
    return path.resolve(process.cwd(), process.env.DATABASE_PATH);
  }
  return path.resolve(process.cwd(), "data", "gurunews.db");
}

export function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    "dev-only-gurunews-session-secret-change-in-production-32chars"
  );
}

export function getCronSecret(): string {
  return process.env.CRON_SECRET || "dev-only-cron-secret";
}

export function getEnvNewsApiConfig() {
  return {
    provider: (process.env.NEWS_API_PROVIDER || "gnews").toLowerCase(),
    baseUrl: process.env.NEWS_API_BASE_URL || "",
    apiKey: process.env.NEWS_API_KEY || "",
    language: process.env.NEWS_API_LANGUAGE || "en",
    country: process.env.NEWS_API_COUNTRY || "in",
    timeoutMs: Number(process.env.NEWS_API_TIMEOUT || "10000"),
    cacheTtlSec: Number(process.env.NEWS_API_CACHE_TTL || "300"),
    syncIntervalMin: Number(process.env.NEWS_API_SYNC_INTERVAL_MIN || "15"),
    maxArticles: Number(process.env.NEWS_API_MAX_ARTICLES || "25"),
    publishingMode:
      (process.env.NEWS_PUBLISHING_MODE || "auto").toLowerCase() === "review"
        ? ("review" as const)
        : ("auto" as const),
  };
}
