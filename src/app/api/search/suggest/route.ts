import { NextResponse } from "next/server";
import { searchSuggestions } from "@/lib/articles/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const suggestions = searchSuggestions(q, 6);
  return NextResponse.json({ suggestions });
}
