import { NextResponse } from "next/server";
import { buildGoogleNewsSitemapXml } from "@/lib/seo/sitemap";

export const dynamic = "force-dynamic";

export async function GET() {
  const xml = buildGoogleNewsSitemapXml();
  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=180, s-maxage=180",
    },
  });
}
