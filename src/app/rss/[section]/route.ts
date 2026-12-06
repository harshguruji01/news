import { NextResponse } from "next/server";
import { buildRssFeedXml } from "@/lib/seo/sitemap";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ section: string }> }
) {
  const { section } = await context.params;
  const clean = section.replace(/\.xml$/i, "");
  if (clean !== "national" && clean !== "international") {
    return new NextResponse("Feed not found", { status: 404 });
  }
  const xml = buildRssFeedXml(clean);
  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
