import { NextResponse } from "next/server";
import { requireAdminRole } from "@/lib/auth/session";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  const articleId = Number.parseInt(id, 10);
  if (Number.isNaN(articleId)) {
    return NextResponse.json({ error: "Invalid article ID" }, { status: 400 });
  }

  const db = getDb();
  const revisions = db
    .prepare(
      "SELECT * FROM article_revisions WHERE article_id = ? ORDER BY id DESC LIMIT 30"
    )
    .all(articleId);

  return NextResponse.json({ revisions });
}
