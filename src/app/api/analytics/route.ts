import { NextResponse } from "next/server";
import { recordArticleView } from "@/lib/articles/queries";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      articleId?: number;
      section?: string;
      categorySlug?: string;
      referrer?: string;
      deviceType?: string;
    };
    if (!body.articleId || typeof body.articleId !== "number") {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    recordArticleView(
      body.articleId,
      body.section || "",
      body.categorySlug || "",
      body.referrer || "",
      body.deviceType || "desktop"
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
