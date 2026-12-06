import { NextResponse } from "next/server";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { recordAuditLog, requireAdminRole } from "@/lib/auth/session";
import { getSiteUrl } from "@/lib/config";
import { getDb } from "@/lib/db";
import { invalidateSitemapCache } from "@/lib/ingestion/pipeline";
import { slugifyTitle } from "@/lib/ingestion/slug";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const auth = await requireAdminRole([
    "editor_in_chief",
    "national_editor",
    "international_editor",
    "news_reviewer",
    "seo_manager",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const articleId = Number.parseInt(id, 10);
  if (Number.isNaN(articleId)) {
    return NextResponse.json({ error: "Invalid article ID" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM news_articles WHERE id = ? LIMIT 1")
    .get(articleId) as Record<string, unknown> | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  const body = (await request.json()) as {
    title?: string;
    summary?: string;
    slug?: string;
    primary_section?: "national" | "international";
    category_id?: number | null;
    status?: string;
    is_featured?: boolean;
    is_breaking?: boolean;
    is_indexable?: boolean;
    correction_note?: string;
  };

  const updates: string[] = [];
  const params: Array<string | number | null> = [];
  const changes: Record<string, unknown> = {};

  if (body.title !== undefined && body.title.trim()) {
    updates.push("title = ?");
    params.push(body.title.trim());
    changes.title = body.title.trim();
  }
  if (body.summary !== undefined) {
    updates.push("summary = ?");
    params.push(body.summary.trim());
    changes.summary = body.summary.trim();
  }
  if (body.primary_section === "national" || body.primary_section === "international") {
    updates.push("primary_section = ?");
    params.push(body.primary_section);
    changes.primary_section = body.primary_section;
  }
  if (body.category_id !== undefined) {
    updates.push("category_id = ?");
    params.push(body.category_id);
    changes.category_id = body.category_id;
  }
  if (body.status !== undefined) {
    updates.push("status = ?");
    params.push(body.status);
    changes.status = body.status;
    if (body.status === "published") {
      updates.push("approved_at = COALESCE(approved_at, datetime('now'))");
      updates.push("reviewed_by = ?");
      params.push(auth.session.userId);
    }
  }
  if (body.is_featured !== undefined) {
    updates.push("is_featured = ?");
    params.push(body.is_featured ? 1 : 0);
    changes.is_featured = body.is_featured;
  }
  if (body.is_breaking !== undefined) {
    updates.push("is_breaking = ?");
    params.push(body.is_breaking ? 1 : 0);
    updates.push("breaking_verified_by = ?");
    params.push(body.is_breaking ? auth.session.email : "");
    changes.is_breaking = body.is_breaking;
  }
  if (body.is_indexable !== undefined) {
    updates.push("is_indexable = ?");
    params.push(body.is_indexable ? 1 : 0);
    changes.is_indexable = body.is_indexable;
  }
  if (body.correction_note !== undefined) {
    updates.push("correction_note = ?");
    params.push(body.correction_note.trim());
    changes.correction_note = body.correction_note.trim();
  }

  let newSlug = existing.slug as string;
  if (body.slug && body.slug.trim()) {
    const cleanSlug = slugifyTitle(body.slug.trim());
    if (cleanSlug && cleanSlug !== existing.slug) {
      newSlug = cleanSlug;
      updates.push("slug = ?");
      params.push(cleanSlug);
      updates.push("canonical_url = ?");
      params.push(`${getSiteUrl()}/news/${cleanSlug}`);
      changes.slug = cleanSlug;
    }
  }

  if (updates.length === 0) {
    return NextResponse.json({ error: "No valid fields provided" }, { status: 400 });
  }

  updates.push("modified_at = datetime('now')");
  updates.push("updated_at = datetime('now')");

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(`UPDATE news_articles SET ${updates.join(", ")} WHERE id = ?`).run(
      ...params,
      articleId
    );

    if (newSlug !== existing.slug) {
      db.prepare(
        "INSERT OR REPLACE INTO article_redirects (old_slug, new_slug) VALUES (?, ?)"
      ).run(existing.slug as string, newSlug);
    }

    db.prepare(`
      INSERT INTO article_revisions (article_id, editor_id, editor_name, changes_json, correction_note)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      articleId,
      auth.session.userId,
      auth.session.name,
      JSON.stringify(changes),
      body.correction_note || ""
    );

    invalidateSitemapCache(db);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 }
    );
  }

  recordAuditLog({
    adminId: auth.session.userId,
    adminEmail: auth.session.email,
    action: "article_updated",
    entityType: "news_article",
    entityId: articleId,
    details: changes,
  });

  const updated = db
    .prepare("SELECT * FROM news_articles WHERE id = ? LIMIT 1")
    .get(articleId);

  return NextResponse.json({ article: updated });
}
