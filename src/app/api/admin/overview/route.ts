import { NextResponse } from "next/server";
import { requireAdminRole } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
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

  const db = getDb();
  const counts = db
    .prepare(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN primary_section = 'national' THEN 1 ELSE 0 END) AS national,
        SUM(CASE WHEN primary_section = 'international' THEN 1 ELSE 0 END) AS international,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published,
        SUM(CASE WHEN status = 'pending_review' THEN 1 ELSE 0 END) AS pending_review,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
        SUM(CASE WHEN status = 'unpublished' THEN 1 ELSE 0 END) AS unpublished,
        SUM(CASE WHEN is_featured = 1 AND status = 'published' THEN 1 ELSE 0 END) AS featured,
        SUM(CASE WHEN is_breaking = 1 AND status = 'published' THEN 1 ELSE 0 END) AS breaking,
        COALESCE(SUM(view_count), 0) AS total_views
      FROM news_articles
    `)
    .get();

  const syncLogs = db
    .prepare("SELECT * FROM news_api_sync_logs ORDER BY id DESC LIMIT 15")
    .all();

  const sitemapLogs = db
    .prepare("SELECT * FROM sitemap_logs ORDER BY id DESC LIMIT 15")
    .all();

  const auditLogs = db
    .prepare("SELECT * FROM admin_audit_logs ORDER BY id DESC LIMIT 25")
    .all();

  const deviceBreakdown = db
    .prepare(
      "SELECT device_type, COUNT(*) as count FROM analytics_events GROUP BY device_type"
    )
    .all();

  const publishingMode = db
    .prepare("SELECT value FROM site_settings WHERE key = 'publishing_mode'")
    .get() as { value: string } | undefined;

  return NextResponse.json({
    user: auth.session,
    counts,
    publishingMode: publishingMode?.value || "auto",
    syncLogs,
    sitemapLogs,
    auditLogs,
    deviceBreakdown,
  });
}
