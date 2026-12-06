import { NextResponse } from "next/server";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { recordAuditLog, requireAdminRole } from "@/lib/auth/session";
import { runIngestionForProvider } from "@/lib/ingestion/pipeline";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const auth = await requireAdminRole(["editor_in_chief"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await request.json().catch(() => ({}))) as {
    providerSlug?: string;
    country?: string;
    category?: string;
  };

  const summary = await runIngestionForProvider(body.providerSlug, {
    country: body.country,
    category: body.category,
  });

  recordAuditLog({
    adminId: auth.session.userId,
    adminEmail: auth.session.email,
    action: "manual_news_sync",
    entityType: "news_provider",
    entityId: summary.providerSlug,
    details: {
      status: summary.status,
      recordsStored: summary.recordsStored,
      duplicatesSkipped: summary.duplicatesSkipped,
    },
  });

  return NextResponse.json({ summary });
}
