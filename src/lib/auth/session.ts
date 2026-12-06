import { cookies } from "next/headers";
import { verifySessionToken, type SessionPayload } from "../crypto";
import { getDb } from "../db";

export const SESSION_COOKIE_NAME = "gurunews_admin_session";

export type AdminRole =
  | "super_admin"
  | "editor_in_chief"
  | "national_editor"
  | "international_editor"
  | "news_reviewer"
  | "seo_manager"
  | "analyst";

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

export function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return true;
  }
  return entry.count < 8;
}

export function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

export function clearLoginAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;

  const db = getDb();
  const user = db
    .prepare("SELECT id, role, is_active FROM admin_users WHERE id = ? LIMIT 1")
    .get(payload.userId) as { id: number; role: string; is_active: number } | undefined;

  if (!user || user.is_active !== 1) return null;
  return { ...payload, role: user.role };
}

export async function requireAdminRole(
  allowedRoles: AdminRole[]
): Promise<{ session: SessionPayload } | { error: string; status: number }> {
  const session = await getAdminSession();
  if (!session) {
    return { error: "Unauthorized", status: 401 };
  }
  if (
    session.role !== "super_admin" &&
    !allowedRoles.includes(session.role as AdminRole)
  ) {
    return { error: "Forbidden: insufficient role permissions", status: 403 };
  }
  return { session };
}

export function recordAuditLog(params: {
  adminId?: number | null;
  adminEmail?: string;
  action: string;
  entityType?: string;
  entityId?: string | number;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): void {
  try {
    const db = getDb();
    db.prepare(`
      INSERT INTO admin_audit_logs (admin_id, admin_email, action, entity_type, entity_id, details_json, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      params.adminId ?? null,
      params.adminEmail || "",
      params.action,
      params.entityType || "",
      params.entityId !== undefined ? String(params.entityId) : "",
      JSON.stringify(params.details ?? {}),
      params.ipAddress || ""
    );
  } catch {
    // non-fatal audit log failure
  }
}
