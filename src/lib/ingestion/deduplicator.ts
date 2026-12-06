import type { DatabaseSync } from "node:sqlite";
import type { NormalizedArticle } from "../news-api/types";

export function normalizeHeadlineForDedup(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isDuplicateArticle(
  db: DatabaseSync,
  providerId: number | null,
  article: NormalizedArticle
): { isDuplicate: boolean; reason?: string } {
  // 1. Check exact provider_id + provider_article_id
  if (providerId !== null && article.providerArticleId) {
    const byProvider = db
      .prepare(
        "SELECT id FROM news_articles WHERE provider_id = ? AND provider_article_id = ? LIMIT 1"
      )
      .get(providerId, article.providerArticleId) as { id: number } | undefined;
    if (byProvider) {
      return { isDuplicate: true, reason: "Matching provider_article_id" };
    }
  }

  // 2. Check canonical original_url
  const byUrl = db
    .prepare("SELECT id FROM news_articles WHERE original_url = ? LIMIT 1")
    .get(article.originalUrl) as { id: number } | undefined;
  if (byUrl) {
    return { isDuplicate: true, reason: "Matching canonical original_url" };
  }

  // 3. Check normalized headline from the SAME publisher within 48 hours
  // (Never merge independent reports from different publishers)
  const normTitle = normalizeHeadlineForDedup(article.title);
  const sameSourceRows = db
    .prepare(
      `SELECT id, title FROM news_articles
       WHERE lower(source_name) = lower(?)
         AND datetime(published_at) >= datetime(?, '-48 hours')
         AND datetime(published_at) <= datetime(?, '+48 hours')
       LIMIT 50`
    )
    .all(article.sourceName, article.publishedAt, article.publishedAt) as Array<{
    id: number;
    title: string;
  }>;

  for (const row of sameSourceRows) {
    if (normalizeHeadlineForDedup(row.title) === normTitle) {
      return {
        isDuplicate: true,
        reason: "Matching normalized headline from same publisher within 48h",
      };
    }
  }

  return { isDuplicate: false };
}
