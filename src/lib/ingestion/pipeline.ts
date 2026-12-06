import type { DatabaseSync } from "node:sqlite";
import { getEnvNewsApiConfig, getSiteUrl } from "../config";
import { decryptSecret } from "../crypto";
import { getDb } from "../db";
import { getProviderAdapter } from "../news-api/adapters";
import type { NormalizedArticle } from "../news-api/types";
import { classifyArticle } from "./classifier";
import { isDuplicateArticle } from "./deduplicator";
import { validateContentRights } from "./rights";
import { generateUniqueSlug } from "./slug";

export interface IngestionSummary {
  providerSlug: string;
  status: "success" | "partial" | "failed" | "skipped";
  recordsFetched: number;
  recordsStored: number;
  duplicatesSkipped: number;
  invalidSkipped: number;
  errorMessage: string;
  durationMs: number;
}

export function invalidateSitemapCache(db: DatabaseSync): void {
  db.prepare(`
    UPDATE sitemap_cache_meta
    SET last_invalidated_at = datetime('now'), version = version + 1
    WHERE key = 'global'
  `).run();
}

export function ingestNormalizedArticles(
  db: DatabaseSync,
  providerId: number | null,
  articles: NormalizedArticle[],
  publishingMode: "auto" | "review" = "auto"
): { stored: number; duplicates: number; invalid: number } {
  let stored = 0;
  let duplicates = 0;
  let invalid = 0;
  const siteUrl = getSiteUrl();

  const findCategory = db.prepare(
    "SELECT id FROM news_categories WHERE slug = ? LIMIT 1"
  );
  const upsertSource = db.prepare(`
    INSERT INTO news_sources (name, slug, domain, country, language)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET name = excluded.name
    RETURNING id
  `);
  const insertArticle = db.prepare(`
    INSERT INTO news_articles (
      provider_id, provider_article_id, source_id, source_name,
      title, slug, summary, content, content_license, allow_full_text,
      original_url, image_url, image_credit, image_alt, author,
      primary_section, category_id, country, region, state_name, language,
      published_at, modified_at, status, is_breaking, breaking_verified_by,
      canonical_url, seo_title, seo_description, is_indexable, verification_notes
    ) VALUES (
      ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?
    )
  `);

  db.exec("BEGIN IMMEDIATE");
  try {
    for (const rawArticle of articles) {
      const rights = validateContentRights(rawArticle);
      if (!rights.valid) {
        invalid++;
        continue;
      }
      const clean = rights.sanitized;

      const dedup = isDuplicateArticle(db, providerId, clean);
      if (dedup.isDuplicate) {
        duplicates++;
        continue;
      }

      const classification = classifyArticle(clean);
      const catRow = findCategory.get(classification.categorySlug) as
        | { id: number }
        | undefined;

      const sourceSlug =
        clean.sourceName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "unknown-source";

      const sourceRow = upsertSource.get(
        clean.sourceName,
        sourceSlug,
        clean.sourceDomain,
        classification.country,
        clean.language
      ) as { id: number };

      const slug = generateUniqueSlug(db, clean.title, clean.originalUrl);
      const canonicalUrl = `${siteUrl}/news/${slug}`;
      const status =
        publishingMode === "review" || classification.needsReview
          ? "pending_review"
          : "published";

      insertArticle.run(
        providerId,
        clean.providerArticleId,
        sourceRow.id,
        clean.sourceName,
        clean.title,
        slug,
        clean.summary,
        clean.content,
        clean.contentLicense,
        clean.allowFullText ? 1 : 0,
        clean.originalUrl,
        clean.imageUrl,
        clean.imageCredit,
        clean.imageAlt,
        clean.author,
        classification.primarySection,
        catRow?.id ?? null,
        classification.country,
        classification.region,
        classification.stateName,
        clean.language,
        clean.publishedAt,
        clean.publishedAt,
        status,
        clean.isBreakingHint ? 1 : 0,
        clean.isBreakingHint ? "provider" : "",
        canonicalUrl,
        `${clean.title} | GuruNEWS`,
        clean.summary.slice(0, 160),
        status === "published" ? 1 : 0,
        classification.reason
      );
      stored++;
    }

    if (stored > 0) {
      invalidateSitemapCache(db);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return { stored, duplicates, invalid };
}

export async function runIngestionForProvider(
  providerSlug?: string,
  options: { country?: string; category?: string; query?: string } = {}
): Promise<IngestionSummary> {
  const start = Date.now();
  const db = getDb();
  const envCfg = getEnvNewsApiConfig();
  const targetSlug = (providerSlug || envCfg.provider).toLowerCase();

  const providerRow = db
    .prepare("SELECT * FROM news_providers WHERE slug = ? LIMIT 1")
    .get(targetSlug) as
    | {
        id: number;
        slug: string;
        base_url: string;
        api_key_encrypted: string;
        is_enabled: number;
      }
    | undefined;

  const apiKey =
    (providerRow?.api_key_encrypted
      ? decryptSecret(providerRow.api_key_encrypted)
      : "") ||
    (targetSlug === envCfg.provider ? envCfg.apiKey : "");

  if (!apiKey && targetSlug !== "custom") {
    const durationMs = Date.now() - start;
    db.prepare(`
      INSERT INTO news_api_sync_logs (provider_id, provider_slug, status, error_message, duration_ms)
      VALUES (?, ?, 'skipped', ?, ?)
    `).run(
      providerRow?.id ?? null,
      targetSlug,
      "No API key configured for provider.",
      durationMs
    );
    return {
      providerSlug: targetSlug,
      status: "skipped",
      recordsFetched: 0,
      recordsStored: 0,
      duplicatesSkipped: 0,
      invalidSkipped: 0,
      errorMessage: "No API key configured for provider.",
      durationMs,
    };
  }

  const modeRow = db
    .prepare("SELECT value FROM site_settings WHERE key = 'publishing_mode'")
    .get() as { value: string } | undefined;
  const publishingMode =
    modeRow?.value === "review" ? "review" : envCfg.publishingMode;

  const adapter = getProviderAdapter(targetSlug);

  try {
    const result = await adapter.fetchHeadlines({
      apiKey,
      baseUrl: providerRow?.base_url || envCfg.baseUrl,
      language: envCfg.language,
      country: options.country ?? envCfg.country,
      category: options.category,
      query: options.query,
      maxArticles: envCfg.maxArticles,
      timeoutMs: envCfg.timeoutMs,
    });

    const stats = ingestNormalizedArticles(
      db,
      providerRow?.id ?? null,
      result.articles,
      publishingMode
    );

    const durationMs = Date.now() - start;
    if (providerRow) {
      db.prepare(`
        UPDATE news_providers
        SET last_sync_at = datetime('now'), last_status = 'success', last_error = '', updated_at = datetime('now')
        WHERE id = ?
      `).run(providerRow.id);
    }

    db.prepare(`
      INSERT INTO news_api_sync_logs (
        provider_id, provider_slug, status, records_fetched,
        records_stored, duplicates_skipped, error_message, duration_ms
      ) VALUES (?, ?, 'success', ?, ?, ?, '', ?)
    `).run(
      providerRow?.id ?? null,
      targetSlug,
      result.rawCount,
      stats.stored,
      stats.duplicates,
      durationMs
    );

    return {
      providerSlug: targetSlug,
      status: "success",
      recordsFetched: result.rawCount,
      recordsStored: stats.stored,
      duplicatesSkipped: stats.duplicates,
      invalidSkipped: stats.invalid,
      errorMessage: "",
      durationMs,
    };
  } catch (err) {
    const durationMs = Date.now() - start;
    const message = err instanceof Error ? err.message : String(err);

    if (providerRow) {
      db.prepare(`
        UPDATE news_providers
        SET last_sync_at = datetime('now'), last_status = 'failed', last_error = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(message.slice(0, 500), providerRow.id);
    }

    db.prepare(`
      INSERT INTO news_api_sync_logs (
        provider_id, provider_slug, status, error_message, duration_ms
      ) VALUES (?, ?, 'failed', ?, ?)
    `).run(providerRow?.id ?? null, targetSlug, message.slice(0, 500), durationMs);

    return {
      providerSlug: targetSlug,
      status: "failed",
      recordsFetched: 0,
      recordsStored: 0,
      duplicatesSkipped: 0,
      invalidSkipped: 0,
      errorMessage: message,
      durationMs,
    };
  }
}
