import { NextResponse } from "next/server";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { recordAuditLog, requireAdminRole } from "@/lib/auth/session";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/crypto";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminRole(["editor_in_chief", "seo_manager", "analyst"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM news_providers ORDER BY id ASC")
    .all() as Array<{
    id: number;
    name: string;
    slug: string;
    base_url: string;
    api_key_encrypted: string;
    is_enabled: number;
    sync_interval_min: number;
    rate_limit_per_hour: number;
    last_sync_at: string | null;
    last_status: string | null;
    last_error: string | null;
  }>;

  // NEVER expose plain-text API keys to the frontend
  const providers = rows.map((p) => {
    const plain = p.api_key_encrypted ? decryptSecret(p.api_key_encrypted) : "";
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      base_url: p.base_url,
      has_api_key: Boolean(plain),
      masked_api_key: plain ? maskSecret(plain) : "",
      is_enabled: p.is_enabled === 1,
      sync_interval_min: p.sync_interval_min,
      rate_limit_per_hour: p.rate_limit_per_hour,
      last_sync_at: p.last_sync_at,
      last_status: p.last_status,
      last_error: p.last_error,
    };
  });

  return NextResponse.json({ providers });
}

export async function PATCH(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const auth = await requireAdminRole(["super_admin"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = (await request.json()) as {
    slug?: string;
    base_url?: string;
    api_key?: string;
    is_enabled?: boolean;
    sync_interval_min?: number;
    publishing_mode?: "auto" | "review";
  };

  const db = getDb();

  if (body.publishing_mode === "auto" || body.publishing_mode === "review") {
    db.prepare(
      "INSERT OR REPLACE INTO site_settings (key, value, updated_at) VALUES ('publishing_mode', ?, datetime('now'))"
    ).run(body.publishing_mode);
  }

  if (body.slug) {
    const updates: string[] = [];
    const params: Array<string | number> = [];

    if (body.base_url !== undefined) {
      updates.push("base_url = ?");
      params.push(body.base_url.trim());
    }
    if (body.api_key !== undefined && body.api_key.trim() !== "") {
      updates.push("api_key_encrypted = ?");
      params.push(encryptSecret(body.api_key.trim()));
    }
    if (body.is_enabled !== undefined) {
      updates.push("is_enabled = ?");
      params.push(body.is_enabled ? 1 : 0);
    }
    if (body.sync_interval_min !== undefined) {
      updates.push("sync_interval_min = ?");
      params.push(Math.max(1, body.sync_interval_min));
    }

    if (updates.length > 0) {
      updates.push("updated_at = datetime('now')");
      db.prepare(
        `UPDATE news_providers SET ${updates.join(", ")} WHERE slug = ?`
      ).run(...params, body.slug);
    }

    recordAuditLog({
      adminId: auth.session.userId,
      adminEmail: auth.session.email,
      action: "provider_config_updated",
      entityType: "news_provider",
      entityId: body.slug,
      details: {
        is_enabled: body.is_enabled,
        api_key_updated: Boolean(body.api_key),
        publishing_mode: body.publishing_mode,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
