import { NextResponse } from "next/server";
import { buildRssFeedXml } from "@/lib/seo/sitemap";

export const dynamic = "force-dynamic";

export async function GET() {
  const xml = buildRssFeedXml();
  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
