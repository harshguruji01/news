import { NextResponse } from "next/server";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { recordAuditLog, requireAdminRole } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { invalidateSitemapCache } from "@/lib/ingestion/pipeline";
import {
  buildArticlesSitemapXml,
  buildGoogleNewsSitemapXml,
  buildSectionSitemapXml,
  buildSitemapIndexXml,
} from "@/lib/seo/sitemap";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const auth = await requireAdminRole(["seo_manager", "editor_in_chief"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = getDb();
  invalidateSitemapCache(db);

  const indexXml = buildSitemapIndexXml();
  const nationalXml = buildSectionSitemapXml("national");
  const internationalXml = buildSectionSitemapXml("international");
  const articlesXml = buildArticlesSitemapXml(1);
  const googleNewsXml = buildGoogleNewsSitemapXml();

  const valid =
    indexXml.includes("<sitemapindex") &&
    nationalXml.includes("<urlset") &&
    internationalXml.includes("<urlset") &&
    articlesXml.includes("<urlset") &&
    googleNewsXml.includes("schemas/sitemap-news/0.9");

  recordAuditLog({
    adminId: auth.session.userId,
    adminEmail: auth.session.email,
    action: "sitemap_regenerated",
    details: { valid },
  });

  return NextResponse.json({ ok: true, valid });
}
