"use strict";
import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { query } from "./db";

const SESSION_HOURS = 12;
const COOKIE_NAME = process.env.NODE_ENV === "production" ? "__Host-vg_session" : "vg_session";
const COOKIE_SECURE = process.env.NODE_ENV === "production";
const DUMMY_HASH = bcrypt.hash("veigin-dummy-password-never-valid", 12);

function cookieOptions() {
  return {
    httpOnly: true as const,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
    secure: COOKIE_SECURE,
  };
}

function hashToken(token: string): string {
  return createHash("sha256").update(Buffer.from(token, "hex")).digest("hex");
}

async function requestDetails() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
  const userAgent = h.get("user-agent")?.slice(0, 255) || null;
  return { ip: ip?.slice(0, 45) ?? null, userAgent };
}

export async function createSession(adminId: number): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const { ip, userAgent } = await requestDetails();

  await query(
    "INSERT INTO admin_sessions (admin_user_id, token_hash, created_at, expires_at, last_used_at, ip, user_agent) " +
      "VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 12 HOUR), NOW(), ?, ?)",
    [adminId, tokenHash, ip, userAgent],
  );

  return token;
}

export const verifySession = cache(async function verifySession(): Promise<{ adminId: number } | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value ?? "";
  if (!/^[a-f0-9]{64}$/i.test(token)) return null;

  const rows = await query<{ id: number; admin_user_id: number }>(
    "SELECT id, admin_user_id FROM admin_sessions WHERE token_hash = ? AND expires_at > NOW() LIMIT 1",
    [hashToken(token)],
  );
  const session = rows[0];
  if (!session) return null;

  await query(
    "UPDATE admin_sessions SET last_used_at = NOW() " +
      "WHERE id = ? AND (last_used_at IS NULL OR last_used_at < DATE_SUB(NOW(), INTERVAL 5 MINUTE))",
    [session.id],
  );

  return { adminId: Number(session.admin_user_id) };
});

export const getCurrentAdmin = cache(async function getCurrentAdmin(): Promise<{ adminId: number; email: string } | null> {
  const session = await verifySession();
  if (!session) return null;

  const rows = await query<{ email: string }>(
    "SELECT email FROM admin_users WHERE id = ? LIMIT 1",
    [session.adminId],
  );
  if (!rows[0]) return null;
  return { adminId: session.adminId, email: rows[0].email };
});

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value ?? "";
  if (/^[a-f0-9]{64}$/i.test(token)) {
    await query("DELETE FROM admin_sessions WHERE token_hash = ?", [hashToken(token)]);
  }
  store.set(COOKIE_NAME, "", { ...cookieOptions(), maxAge: 0 });
}

async function recordAttempt(email: string): Promise<void> {
  const { ip } = await requestDetails();
  await query("INSERT INTO admin_login_attempts (email, ip) VALUES (?, ?)", [email, ip]);
}

async function checkRateLimit(email: string): Promise<{ allowed: boolean; resetMs: number }> {
  const rows = await query<{ total: number; oldest: string | null }>(
    "SELECT COUNT(*) AS total, MIN(created_at) AS oldest FROM admin_login_attempts " +
      "WHERE email = ? AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)",
    [email],
  );
  const total = Number(rows[0]?.total ?? 0);
  if (total < 5) return { allowed: true, resetMs: 0 };

  const oldest = rows[0]?.oldest ? new Date(rows[0].oldest).getTime() : Date.now();
  return { allowed: false, resetMs: Math.max(15 * 60 * 1000 - (Date.now() - oldest), 0) };
}

export async function attemptLogin(
  email: string,
  password: string,
): Promise<{ success: boolean; message: string; adminId?: number; blockUntil?: number }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || password.length < 1) {
    return { success: false, message: "Invalid email or password" };
  }

  const limited = await checkRateLimit(normalizedEmail);
  if (!limited.allowed) {
    await recordAttempt(normalizedEmail);
    return { success: false, message: "Invalid email or password", blockUntil: limited.resetMs };
  }

  const users = await query<{ id: number; email: string; password_hash: string }>(
    "SELECT id, email, password_hash FROM admin_users WHERE email = ? LIMIT 1",
    [normalizedEmail],
  );
  const storedHash = users[0]?.password_hash ?? await DUMMY_HASH;
  const matches = await bcrypt.compare(password, storedHash);
  await recordAttempt(normalizedEmail);

  if (!users[0] || !matches) {
    return { success: false, message: "Invalid email or password" };
  }

  const token = await createSession(Number(users[0].id));
  const store = await cookies();
  store.set(COOKIE_NAME, token, cookieOptions());
  await query("DELETE FROM admin_login_attempts WHERE email = ?", [normalizedEmail]);

  return { success: true, message: "Signed in successfully", adminId: Number(users[0].id) };
}
