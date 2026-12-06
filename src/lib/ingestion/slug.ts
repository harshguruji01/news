import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 85)
    .replace(/^-|-$/g, "");
  return base || "news-story";
}

export function generateUniqueSlug(db: DatabaseSync, title: string, seed = ""): string {
  const base = slugifyTitle(title);
  const existing = db
    .prepare("SELECT id FROM news_articles WHERE slug = ? LIMIT 1")
    .get(base) as { id: number } | undefined;

  if (!existing) {
    return base;
  }

  const hash = crypto
    .createHash("sha1")
    .update(`${title}:${seed}:${Date.now()}`)
    .digest("hex")
    .slice(0, 6);
  const candidate = `${base}-${hash}`;

  const collision = db
    .prepare("SELECT id FROM news_articles WHERE slug = ? LIMIT 1")
    .get(candidate) as { id: number } | undefined;
  if (!collision) {
    return candidate;
  }

  return `${base}-${crypto.randomBytes(3).toString("hex")}`;
}
