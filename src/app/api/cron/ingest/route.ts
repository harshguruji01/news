import { NextResponse } from "next/server";
import { getCronSecret } from "@/lib/config";
import { getDb } from "@/lib/db";
import { runIngestionForProvider } from "@/lib/ingestion/pipeline";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token || token !== getCronSecret()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const enabledProviders = db
    .prepare("SELECT slug FROM news_providers WHERE is_enabled = 1")
    .all() as Array<{ slug: string }>;

  if (enabledProviders.length === 0) {
    const summary = await runIngestionForProvider();
    return NextResponse.json({ results: [summary] });
  }

  const results = [];
  for (const p of enabledProviders) {
    results.push(await runIngestionForProvider(p.slug));
  }
  return NextResponse.json({ results });
}
