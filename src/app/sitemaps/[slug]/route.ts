import { NextResponse } from "next/server";
import {
  buildArticlesSitemapXml,
  buildSectionSitemapXml,
} from "@/lib/seo/sitemap";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const clean = slug.replace(/\.xml$/i, "");

  if (clean === "national") {
    return new NextResponse(buildSectionSitemapXml("national"), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=300",
      },
    });
  }

  if (clean === "international") {
    return new NextResponse(buildSectionSitemapXml("international"), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=300",
      },
    });
  }

  const match = clean.match(/^articles-(\d+)$/);
  if (match) {
    const page = Number.parseInt(match[1], 10);
    return new NextResponse(buildArticlesSitemapXml(page), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=300, s-maxage=300",
      },
    });
  }

  return new NextResponse("Sitemap not found", { status: 404 });
}
