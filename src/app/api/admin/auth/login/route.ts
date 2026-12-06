import { NextResponse } from "next/server";
import { signSessionToken, verifyPassword } from "@/lib/crypto";
import { getDb } from "@/lib/db";
import {
  checkLoginRateLimit,
  clearLoginAttempts,
  recordAuditLog,
  recordFailedLogin,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") || "local";
  if (!checkLoginRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait 15 minutes." },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const db = getDb();
    const user = db
      .prepare("SELECT * FROM admin_users WHERE email = ? AND is_active = 1 LIMIT 1")
      .get(email) as
      | {
          id: number;
          email: string;
          name: string;
          password_hash: string;
          role: string;
        }
      | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      recordFailedLogin(ip);
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    clearLoginAttempts(ip);
    db.prepare("UPDATE admin_users SET last_login_at = datetime('now') WHERE id = ?").run(
      user.id
    );

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
    });

    recordAuditLog({
      adminId: user.id,
      adminEmail: user.email,
      action: "admin_login",
      ipAddress: ip,
    });

    const response = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}
