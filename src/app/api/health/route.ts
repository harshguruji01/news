import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const row = db
      .prepare("SELECT COUNT(*) as published FROM news_articles WHERE status = 'published'")
      .get() as { published: number };
    return NextResponse.json({
      status: "ok",
      service: "GuruNEWS",
      publishedArticles: row.published,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        status: "error",
        message: err instanceof Error ? err.message : "Database error",
      },
      { status: 500 }
    );
  }
}
