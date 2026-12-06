import { getDb } from "../db";
import type { PrimarySection } from "../news-api/types";

export interface ArticleRecord {
  id: number;
  provider_id: number | null;
  provider_article_id: string;
  source_id: number | null;
  source_name: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  content_license: string;
  allow_full_text: number;
  original_url: string;
  image_url: string;
  image_credit: string;
  image_alt: string;
  author: string;
  primary_section: PrimarySection;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  country: string;
  region: string;
  state_name: string;
  language: string;
  published_at: string;
  modified_at: string;
  fetched_at: string;
  status: string;
  is_featured: number;
  is_breaking: number;
  breaking_verified_by: string;
  view_count: number;
  canonical_url: string;
  seo_title: string;
  seo_description: string;
  is_indexable: number;
  verification_notes: string;
  correction_note: string;
}

export interface CategoryRecord {
  id: number;
  name: string;
  slug: string;
  primary_section: "national" | "international" | "both";
  description: string;
  display_order: number;
  is_active: number;
}

const ARTICLE_SELECT = `
  SELECT a.*, c.name AS category_name, c.slug AS category_slug
  FROM news_articles a
  LEFT JOIN news_categories c ON a.category_id = c.id
`;

export function getActiveCategories(): CategoryRecord[] {
  const db = getDb();
  return db
    .prepare(
      "SELECT * FROM news_categories WHERE is_active = 1 ORDER BY display_order ASC, name ASC"
    )
    .all() as unknown as CategoryRecord[];
}

export function getCategoryBySlug(slug: string): CategoryRecord | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM news_categories WHERE slug = ? AND is_active = 1 LIMIT 1")
    .get(slug) as unknown as CategoryRecord | undefined;
  return row ?? null;
}

export interface ArticleListFilters {
  section?: PrimarySection;
  categorySlug?: string;
  country?: string;
  region?: string;
  stateName?: string;
  sourceName?: string;
  dateFrom?: string;
  dateTo?: string;
  query?: string;
  sort?: "latest" | "trending";
  page?: number;
  limit?: number;
}

export function listPublishedArticles(filters: ArticleListFilters = {}): {
  articles: ArticleRecord[];
  total: number;
  page: number;
  totalPages: number;
} {
  const db = getDb();
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(50, Math.max(1, filters.limit ?? 12));
  const offset = (page - 1) * limit;

  const conditions: string[] = ["a.status = 'published'"];
  const params: Array<string | number> = [];

  if (filters.section) {
    conditions.push("a.primary_section = ?");
    params.push(filters.section);
  }
  if (filters.categorySlug) {
    conditions.push("c.slug = ?");
    params.push(filters.categorySlug);
  }
  if (filters.country) {
    conditions.push("lower(a.country) = lower(?)");
    params.push(filters.country);
  }
  if (filters.region) {
    conditions.push("lower(a.region) = lower(?)");
    params.push(filters.region);
  }
  if (filters.stateName) {
    conditions.push("lower(a.state_name) = lower(?)");
    params.push(filters.stateName);
  }
  if (filters.sourceName) {
    conditions.push("lower(a.source_name) = lower(?)");
    params.push(filters.sourceName);
  }
  if (filters.dateFrom) {
    conditions.push("date(a.published_at) >= date(?)");
    params.push(filters.dateFrom);
  }
  if (filters.dateTo) {
    conditions.push("date(a.published_at) <= date(?)");
    params.push(filters.dateTo);
  }

  let joinFts = "";
  if (filters.query && filters.query.trim()) {
    const cleanQ = filters.query
      .trim()
      .replace(/["'*^()]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .map((term) => `"${term}"*`)
      .join(" ");
    if (cleanQ) {
      joinFts = "INNER JOIN news_articles_fts fts ON fts.rowid = a.id";
      conditions.push("news_articles_fts MATCH ?");
      params.push(cleanQ);
    }
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const orderBy =
    filters.sort === "trending"
      ? "ORDER BY (a.view_count + CASE WHEN datetime(a.published_at) >= datetime('now', '-24 hours') THEN 25 ELSE 0 END) DESC, a.published_at DESC"
      : "ORDER BY a.published_at DESC, a.id DESC";

  const countRow = db
    .prepare(
      `SELECT COUNT(*) as total
       FROM news_articles a
       LEFT JOIN news_categories c ON a.category_id = c.id
       ${joinFts}
       ${whereClause}`
    )
    .get(...params) as { total: number };

  const articles = db
    .prepare(
      `SELECT a.*, c.name AS category_name, c.slug AS category_slug
       FROM news_articles a
       LEFT JOIN news_categories c ON a.category_id = c.id
       ${joinFts}
       ${whereClause}
       ${orderBy}
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as unknown as ArticleRecord[];

  const total = countRow?.total ?? 0;
  return {
    articles,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function getBreakingArticles(limit = 10): ArticleRecord[] {
  const db = getDb();
  return db
    .prepare(
      `${ARTICLE_SELECT}
       WHERE a.status = 'published' AND a.is_breaking = 1 AND a.breaking_verified_by != ''
       ORDER BY a.published_at DESC
       LIMIT ?`
    )
    .all(limit) as unknown as ArticleRecord[];
}

export function getFeaturedArticles(limit = 4): ArticleRecord[] {
  const db = getDb();
  const featured = db
    .prepare(
      `${ARTICLE_SELECT}
       WHERE a.status = 'published' AND a.is_featured = 1
       ORDER BY a.published_at DESC
       LIMIT ?`
    )
    .all(limit) as unknown as ArticleRecord[];

  if (featured.length >= limit) return featured;

  const existingIds = featured.map((f) => f.id);
  const placeholders = existingIds.length > 0 ? `AND a.id NOT IN (${existingIds.map(() => "?").join(",")})` : "";
  const remaining = db
    .prepare(
      `${ARTICLE_SELECT}
       WHERE a.status = 'published' ${placeholders}
       ORDER BY a.published_at DESC
       LIMIT ?`
    )
    .all(...existingIds, limit - featured.length) as unknown as ArticleRecord[];

  return [...featured, ...remaining];
}

export function getPublishedArticleBySlug(slug: string): {
  article: ArticleRecord | null;
  redirectSlug?: string;
} {
  const db = getDb();
  const article = db
    .prepare(
      `${ARTICLE_SELECT}
       WHERE a.slug = ? AND a.status = 'published'
       LIMIT 1`
    )
    .get(slug) as unknown as ArticleRecord | undefined;

  if (article) {
    return { article };
  }

  const redirect = db
    .prepare("SELECT new_slug FROM article_redirects WHERE old_slug = ? LIMIT 1")
    .get(slug) as { new_slug: string } | undefined;

  if (redirect) {
    return { article: null, redirectSlug: redirect.new_slug };
  }

  return { article: null };
}

export function getRelatedArticles(
  article: ArticleRecord,
  limit = 6
): ArticleRecord[] {
  const db = getDb();
  return db
    .prepare(
      `${ARTICLE_SELECT}
       WHERE a.status = 'published'
         AND a.id != ?
         AND (a.category_id = ? OR a.primary_section = ?)
       ORDER BY
         CASE WHEN a.category_id = ? AND a.primary_section = ? THEN 0
              WHEN a.primary_section = ? THEN 1
              ELSE 2 END,
         a.published_at DESC
       LIMIT ?`
    )
    .all(
      article.id,
      article.category_id ?? -1,
      article.primary_section,
      article.category_id ?? -1,
      article.primary_section,
      article.primary_section,
      limit
    ) as unknown as ArticleRecord[];
}

export function getFilterFacets(section?: PrimarySection): {
  countries: string[];
  regions: string[];
  states: string[];
  sources: string[];
} {
  const db = getDb();
  const sectionWhere = section ? "AND primary_section = ?" : "";
  const args = section ? [section] : [];

  const countries = (
    db
      .prepare(
        `SELECT DISTINCT country FROM news_articles
         WHERE status = 'published' AND country != '' ${sectionWhere}
         ORDER BY country ASC LIMIT 50`
      )
      .all(...args) as Array<{ country: string }>
  ).map((r) => r.country);

  const regions = (
    db
      .prepare(
        `SELECT DISTINCT region FROM news_articles
         WHERE status = 'published' AND region != '' ${sectionWhere}
         ORDER BY region ASC LIMIT 25`
      )
      .all(...args) as Array<{ region: string }>
  ).map((r) => r.region);

  const states = (
    db
      .prepare(
        `SELECT DISTINCT state_name FROM news_articles
         WHERE status = 'published' AND state_name != '' ${sectionWhere}
         ORDER BY state_name ASC LIMIT 40`
      )
      .all(...args) as Array<{ state_name: string }>
  ).map((r) => r.state_name);

  const sources = (
    db
      .prepare(
        `SELECT DISTINCT source_name FROM news_articles
         WHERE status = 'published' AND source_name != '' ${sectionWhere}
         ORDER BY source_name ASC LIMIT 50`
      )
      .all(...args) as Array<{ source_name: string }>
  ).map((r) => r.source_name);

  return { countries, regions, states, sources };
}

export function searchSuggestions(prefix: string, limit = 6): Array<{ title: string; slug: string; primary_section: string }> {
  const db = getDb();
  const q = prefix.trim();
  if (q.length < 2) return [];
  const like = `%${q}%`;
  return db
    .prepare(
      `SELECT title, slug, primary_section
       FROM news_articles
       WHERE status = 'published' AND (title LIKE ? OR source_name LIKE ?)
       ORDER BY published_at DESC
       LIMIT ?`
    )
    .all(like, like, limit) as Array<{ title: string; slug: string; primary_section: string }>;
}

export function recordArticleView(
  articleId: number,
  section: string,
  categorySlug: string,
  referrer: string,
  deviceType: string
): void {
  const db = getDb();
  db.prepare("UPDATE news_articles SET view_count = view_count + 1 WHERE id = ?").run(
    articleId
  );
  db.prepare(`
    INSERT INTO analytics_events (event_type, article_id, section, category_slug, referrer, device_type)
    VALUES ('article_view', ?, ?, ?, ?, ?)
  `).run(articleId, section, categorySlug, referrer.slice(0, 200), deviceType);
}

export function getLastSyncTimestamp(): string | null {
  const db = getDb();
  const row = db
    .prepare(
      "SELECT created_at FROM news_api_sync_logs WHERE status = 'success' ORDER BY id DESC LIMIT 1"
    )
    .get() as { created_at: string } | undefined;
  return row?.created_at ?? null;
}
