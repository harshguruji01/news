import { NextResponse } from "next/server";
import { listPublishedArticles } from "@/lib/articles/queries";
import type { PrimarySection } from "@/lib/news-api/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sectionParam = searchParams.get("section");
  const section: PrimarySection | undefined =
    sectionParam === "national" || sectionParam === "international"
      ? sectionParam
      : undefined;

  const sortParam = searchParams.get("sort");
  const sort = sortParam === "trending" ? "trending" : "latest";

  const result = listPublishedArticles({
    section,
    categorySlug: searchParams.get("category") || undefined,
    country: searchParams.get("country") || undefined,
    region: searchParams.get("region") || undefined,
    stateName: searchParams.get("state") || undefined,
    sourceName: searchParams.get("source") || undefined,
    dateFrom: searchParams.get("dateFrom") || undefined,
    dateTo: searchParams.get("dateTo") || undefined,
    query: searchParams.get("q") || undefined,
    sort,
    page: Number.parseInt(searchParams.get("page") || "1", 10) || 1,
    limit: Number.parseInt(searchParams.get("limit") || "12", 10) || 12,
  });

  return NextResponse.json(result);
}
