import { NextResponse } from "next/server";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { recordAuditLog, requireAdminRole } from "@/lib/auth/session";
import { getSiteUrl } from "@/lib/config";
import { getDb } from "@/lib/db";
import { invalidateSitemapCache } from "@/lib/ingestion/pipeline";
import { validateContentRights } from "@/lib/ingestion/rights";
import { generateUniqueSlug } from "@/lib/ingestion/slug";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdminRole([
    "editor_in_chief",
    "national_editor",
    "international_editor",
    "news_reviewer",
    "seo_manager",
    "analyst",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "";
  const section = searchParams.get("section") || "";
  const q = searchParams.get("q") || "";
  const limit = Math.min(100, Number.parseInt(searchParams.get("limit") || "40", 10) || 40);

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (status) {
    conditions.push("a.status = ?");
    params.push(status);
  }
  if (section) {
    conditions.push("a.primary_section = ?");
    params.push(section);
  }
  if (q.trim()) {
    conditions.push("(a.title LIKE ? OR a.source_name LIKE ?)");
    const like = `%${q.trim()}%`;
    params.push(like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const db = getDb();
  const articles = db
    .prepare(
      `SELECT a.*, c.name AS category_name, c.slug AS category_slug
       FROM news_articles a
       LEFT JOIN news_categories c ON a.category_id = c.id
       ${where}
       ORDER BY a.published_at DESC, a.id DESC
       LIMIT ?`
    )
    .all(...params, limit);

  const categories = db
    .prepare("SELECT * FROM news_categories ORDER BY display_order ASC")
    .all();

  return NextResponse.json({ articles, categories });
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const auth = await requireAdminRole([
    "editor_in_chief",
    "national_editor",
    "international_editor",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await request.json()) as {
    title?: string;
    summary?: string;
    content?: string;
    primary_section?: "national" | "international";
    category_id?: number | null;
    source_name?: string;
    original_url?: string;
    image_url?: string;
    image_credit?: string;
    country?: string;
    region?: string;
    author?: string;
    status?: "published" | "pending_review";
    is_featured?: boolean;
    is_breaking?: boolean;
  };

  const rights = validateContentRights({
    providerArticleId: `manual-${Date.now()}`,
    title: body.title || "",
    summary: body.summary || "",
    content: body.content || "",
    contentLicense: body.content ? "licensed_full_text" : "summary_only",
    allowFullText: Boolean(body.content),
    originalUrl: body.original_url || getSiteUrl(),
    imageUrl: body.image_url || "",
    imageCredit: body.image_credit || "GuruNEWS Editorial",
    imageAlt: body.title || "",
    sourceName: body.source_name || "GuruNEWS Editorial Desk",
    sourceDomain: "news.webguruji.online",
    author: body.author || auth.session.name,
    categoryHint: "",
    countryHint: body.country || (body.primary_section === "national" ? "IN" : ""),
    language: "en",
    publishedAt: new Date().toISOString(),
    isBreakingHint: Boolean(body.is_breaking),
  });

  if (!rights.valid) {
    return NextResponse.json({ error: rights.reason || "Invalid article data" }, { status: 400 });
  }

  const clean = rights.sanitized;
  const db = getDb();
  const slug = generateUniqueSlug(db, clean.title, String(Date.now()));
  const section = body.primary_section === "national" ? "national" : "international";
  const status = body.status === "pending_review" ? "pending_review" : "published";
  const canonicalUrl = `${getSiteUrl()}/news/${slug}`;

  const result = db.prepare(`
    INSERT INTO news_articles (
      provider_article_id, source_name, title, slug, summary, content,
      content_license, allow_full_text, original_url, image_url, image_credit, image_alt,
      author, primary_section, category_id, country, region, language,
      published_at, modified_at, status, is_featured, is_breaking, breaking_verified_by,
      canonical_url, seo_title, seo_description, is_indexable, reviewed_by, approved_at
    ) VALUES (
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, datetime('now')
    )
  `).run(
    clean.providerArticleId,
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
    section,
    body.category_id ?? null,
    body.country || (section === "national" ? "India" : "Global"),
    body.region || (section === "national" ? "Asia" : "World"),
    "en",
    clean.publishedAt,
    clean.publishedAt,
    status,
    body.is_featured ? 1 : 0,
    body.is_breaking ? 1 : 0,
    body.is_breaking ? auth.session.email : "",
    canonicalUrl,
    `${clean.title} | GuruNEWS`,
    clean.summary.slice(0, 160),
    status === "published" ? 1 : 0,
    auth.session.userId
  );

  invalidateSitemapCache(db);
  recordAuditLog({
    adminId: auth.session.userId,
    adminEmail: auth.session.email,
    action: "manual_article_created",
    entityType: "news_article",
    entityId: Number(result.lastInsertRowid),
    details: { title: clean.title, section, status },
  });

  return NextResponse.json(
    { id: Number(result.lastInsertRowid), slug, canonicalUrl },
    { status: 201 }
  );
}
