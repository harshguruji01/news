import { getSiteUrl, SITE_NAME } from "../config";
import { getDb } from "../db";

export const SITEMAP_PAGE_SIZE = 10000;

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function formatIsoDate(raw: string | null | undefined): string {
  if (!raw) return new Date().toISOString();
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function logSitemapGeneration(
  sitemapType: string,
  urlCount: number,
  isValidXml = true,
  errorMessage = ""
): void {
  try {
    const db = getDb();
    db.prepare(`
      INSERT INTO sitemap_logs (sitemap_type, url_count, is_valid_xml, error_message)
      VALUES (?, ?, ?, ?)
    `).run(sitemapType, urlCount, isValidXml ? 1 : 0, errorMessage);
  } catch {
    // non-fatal logging failure
  }
}

export function buildSitemapIndexXml(): string {
  const db = getDb();
  const siteUrl = getSiteUrl();

  const totalRow = db
    .prepare(
      "SELECT COUNT(*) as count, MAX(modified_at) as lastmod FROM news_articles WHERE status = 'published' AND is_indexable = 1"
    )
    .get() as { count: number; lastmod: string | null };

  const totalArticles = totalRow?.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalArticles / SITEMAP_PAGE_SIZE));
  const lastMod = formatIsoDate(totalRow?.lastmod);

  const entries: string[] = [
    `<sitemap><loc>${escapeXml(`${siteUrl}/sitemap-static.xml`)}</loc><lastmod>${lastMod}</lastmod></sitemap>`,
    `<sitemap><loc>${escapeXml(`${siteUrl}/sitemaps/national.xml`)}</loc><lastmod>${lastMod}</lastmod></sitemap>`,
    `<sitemap><loc>${escapeXml(`${siteUrl}/sitemaps/international.xml`)}</loc><lastmod>${lastMod}</lastmod></sitemap>`,
    `<sitemap><loc>${escapeXml(`${siteUrl}/news-sitemap.xml`)}</loc><lastmod>${lastMod}</lastmod></sitemap>`,
  ];

  for (let p = 1; p <= pageCount; p++) {
    entries.push(
      `<sitemap><loc>${escapeXml(`${siteUrl}/sitemaps/articles-${p}`)}</loc><lastmod>${lastMod}</lastmod></sitemap>`
    );
  }

  logSitemapGeneration("index", entries.length);

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</sitemapindex>`;
}

export function buildStaticSitemapXml(): string {
  const siteUrl = getSiteUrl();
  const db = getDb();
  const categories = db
    .prepare("SELECT slug FROM news_categories WHERE is_active = 1 ORDER BY display_order ASC")
    .all() as Array<{ slug: string }>;

  const staticPaths = [
    { path: "/", freq: "always", priority: "1.0" },
    { path: "/national", freq: "hourly", priority: "0.9" },
    { path: "/international", freq: "hourly", priority: "0.9" },
    { path: "/latest", freq: "hourly", priority: "0.8" },
    { path: "/trending", freq: "hourly", priority: "0.8" },
    { path: "/about", freq: "monthly", priority: "0.5" },
    { path: "/contact", freq: "monthly", priority: "0.5" },
    { path: "/editorial-policy", freq: "monthly", priority: "0.5" },
    { path: "/privacy-policy", freq: "monthly", priority: "0.4" },
    { path: "/terms-of-service", freq: "monthly", priority: "0.4" },
    ...categories.map((c) => ({
      path: `/category/${c.slug}`,
      freq: "hourly",
      priority: "0.7",
    })),
  ];

  const urls = staticPaths.map(
    (item) =>
      `  <url><loc>${escapeXml(`${siteUrl}${item.path}`)}</loc><changefreq>${item.freq}</changefreq><priority>${item.priority}</priority></url>`
  );

  logSitemapGeneration("static", urls.length);

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
}

export function buildArticlesSitemapXml(page: number): string {
  const db = getDb();
  const siteUrl = getSiteUrl();
  const safePage = Math.max(1, page);
  const offset = (safePage - 1) * SITEMAP_PAGE_SIZE;

  const rows = db
    .prepare(
      `SELECT slug, canonical_url, modified_at
       FROM news_articles
       WHERE status = 'published' AND is_indexable = 1
       ORDER BY published_at DESC, id DESC
       LIMIT ? OFFSET ?`
    )
    .all(SITEMAP_PAGE_SIZE, offset) as Array<{
    slug: string;
    canonical_url: string;
    modified_at: string;
  }>;

  const urls = rows.map((row) => {
    const loc = row.canonical_url || `${siteUrl}/news/${row.slug}`;
    return `  <url><loc>${escapeXml(loc)}</loc><lastmod>${formatIsoDate(row.modified_at)}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>`;
  });

  logSitemapGeneration(`articles-${safePage}`, urls.length);

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
}

export function buildSectionSitemapXml(section: "national" | "international"): string {
  const db = getDb();
  const siteUrl = getSiteUrl();

  const rows = db
    .prepare(
      `SELECT slug, canonical_url, modified_at
       FROM news_articles
       WHERE status = 'published' AND is_indexable = 1 AND primary_section = ?
       ORDER BY published_at DESC, id DESC
       LIMIT ?`
    )
    .all(section, SITEMAP_PAGE_SIZE) as Array<{
    slug: string;
    canonical_url: string;
    modified_at: string;
  }>;

  const urls = rows.map((row) => {
    const loc = row.canonical_url || `${siteUrl}/news/${row.slug}`;
    return `  <url><loc>${escapeXml(loc)}</loc><lastmod>${formatIsoDate(row.modified_at)}</lastmod><changefreq>hourly</changefreq><priority>0.85</priority></url>`;
  });

  logSitemapGeneration(section, urls.length);

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
}

export function buildGoogleNewsSitemapXml(): string {
  const db = getDb();
  const siteUrl = getSiteUrl();

  // Google News sitemaps must only include articles published within the last 48 hours
  const rows = db
    .prepare(
      `SELECT slug, canonical_url, title, language, published_at
       FROM news_articles
       WHERE status = 'published'
         AND is_indexable = 1
         AND datetime(published_at) >= datetime('now', '-48 hours')
       ORDER BY published_at DESC
       LIMIT 1000`
    )
    .all() as Array<{
    slug: string;
    canonical_url: string;
    title: string;
    language: string;
    published_at: string;
  }>;

  const urls = rows.map((row) => {
    const loc = row.canonical_url || `${siteUrl}/news/${row.slug}`;
    const lang = (row.language || "en").slice(0, 5);
    return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <news:news>
      <news:publication>
        <news:name>${escapeXml(SITE_NAME)}</news:name>
        <news:language>${escapeXml(lang)}</news:language>
      </news:publication>
      <news:publication_date>${formatIsoDate(row.published_at)}</news:publication_date>
      <news:title>${escapeXml(row.title)}</news:title>
    </news:news>
  </url>`;
  });

  logSitemapGeneration("google-news", urls.length);

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls.join("\n")}
</urlset>`;
}

export function buildRssFeedXml(section?: "national" | "international"): string {
  const db = getDb();
  const siteUrl = getSiteUrl();
  const sectionFilter = section ? "AND a.primary_section = ?" : "";
  const args = section ? [section] : [];

  const rows = db
    .prepare(
      `SELECT a.title, a.slug, a.canonical_url, a.summary, a.source_name, a.published_at, c.name as category_name
       FROM news_articles a
       LEFT JOIN news_categories c ON a.category_id = c.id
       WHERE a.status = 'published' ${sectionFilter}
       ORDER BY a.published_at DESC
       LIMIT 50`
    )
    .all(...args) as Array<{
    title: string;
    slug: string;
    canonical_url: string;
    summary: string;
    source_name: string;
    published_at: string;
    category_name: string | null;
  }>;

  const feedTitle = section
    ? `${SITE_NAME} — ${section === "national" ? "National (India)" : "International"} News`
    : `${SITE_NAME} — Latest National & International News`;
  const feedLink = section ? `${siteUrl}/${section}` : siteUrl;

  const items = rows.map((row) => {
    const link = row.canonical_url || `${siteUrl}/news/${row.slug}`;
    const pubDate = new Date(row.published_at).toUTCString();
    return `    <item>
      <title>${escapeXml(row.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(row.summary)}</description>
      <source url="${escapeXml(link)}">${escapeXml(row.source_name)}</source>
      ${row.category_name ? `<category>${escapeXml(row.category_name)}</category>` : ""}
    </item>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(feedTitle)}</title>
    <link>${escapeXml(feedLink)}</link>
    <description>Your World. Your News. Your Knowledge.</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items.join("\n")}
  </channel>
</rss>`;
}
