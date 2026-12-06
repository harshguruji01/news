import { NextResponse } from "next/server";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { recordAuditLog, requireAdminRole } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminRole([
    "editor_in_chief",
    "national_editor",
    "international_editor",
    "seo_manager",
    "analyst",
  ]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = getDb();
  const categories = db
    .prepare(
      `SELECT c.*, COUNT(a.id) as article_count
       FROM news_categories c
       LEFT JOIN news_articles a ON a.category_id = c.id
       GROUP BY c.id
       ORDER BY c.display_order ASC`
    )
    .all();

  const sources = db
    .prepare(
      `SELECT s.*, COUNT(a.id) as article_count
       FROM news_sources s
       LEFT JOIN news_articles a ON a.source_id = s.id
       GROUP BY s.id
       ORDER BY article_count DESC, s.name ASC
       LIMIT 100`
    )
    .all();

  const media = db
    .prepare(
      `SELECT id, title, slug, image_url, image_credit, image_alt, source_name, published_at
       FROM news_articles
       WHERE image_url != ''
       ORDER BY published_at DESC
       LIMIT 60`
    )
    .all();

  const sectionViews = db
    .prepare(
      `SELECT primary_section, SUM(view_count) as views, COUNT(*) as count
       FROM news_articles
       WHERE status = 'published'
       GROUP BY primary_section`
    )
    .all();

  const topArticles = db
    .prepare(
      `SELECT id, title, slug, primary_section, source_name, view_count
       FROM news_articles
       WHERE status = 'published'
       ORDER BY view_count DESC, published_at DESC
       LIMIT 10`
    )
    .all();

  const deviceStats = db
    .prepare(
      "SELECT device_type, COUNT(*) as count FROM analytics_events GROUP BY device_type"
    )
    .all();

  return NextResponse.json({
    categories,
    sources,
    media,
    analytics: { sectionViews, topArticles, deviceStats },
  });
}

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const auth = await requireAdminRole(["editor_in_chief", "seo_manager"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await request.json()) as {
    type: "category" | "source";
    id: number;
    is_active?: boolean;
    is_enabled?: boolean;
  };

  const db = getDb();
  if (body.type === "category" && typeof body.is_active === "boolean") {
    db.prepare("UPDATE news_categories SET is_active = ? WHERE id = ?").run(
      body.is_active ? 1 : 0,
      body.id
    );
    recordAuditLog({
      adminId: auth.session.userId,
      adminEmail: auth.session.email,
      action: "category_toggled",
      entityType: "news_category",
      entityId: body.id,
      details: { is_active: body.is_active },
    });
  } else if (body.type === "source" && typeof body.is_enabled === "boolean") {
    db.prepare("UPDATE news_sources SET is_enabled = ? WHERE id = ?").run(
      body.is_enabled ? 1 : 0,
      body.id
    );
    recordAuditLog({
      adminId: auth.session.userId,
      adminEmail: auth.session.email,
      action: "source_toggled",
      entityType: "news_source",
      entityId: body.id,
      details: { is_enabled: body.is_enabled },
    });
  }

  return NextResponse.json({ ok: true });
}
