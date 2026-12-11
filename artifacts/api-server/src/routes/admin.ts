import { Router, type Request } from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, count, desc, gte, ilike, or } from "drizzle-orm";
import {
  db, usersTable, workoutSessionsTable, progressTable, savedPlansTable,
} from "@workspace/db";

const router = Router();
const COOKIE_NAME = "fitgenie_admin";
const SESSION_SECONDS = 8 * 60 * 60;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}
function safeEqual(a: string, b: string) {
  const left = createHmac("sha256", "fitgenie-compare").update(a).digest();
  const right = createHmac("sha256", "fitgenie-compare").update(b).digest();
  return timingSafeEqual(left, right);
}
function createToken(secret: string) {
  const payload = Buffer.from(JSON.stringify({
    role: "admin",
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
  })).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}
function isAdmin(req: Request) {
  const secret = process.env.FITGENIE_ADMIN_SESSION_SECRET;
  const token = req.cookies?.[COOKIE_NAME];
  if (!secret || typeof token !== "string") return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload, secret))) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.role === "admin" && Number(data.exp) > Math.floor(Date.now() / 1000);
  } catch { return false; }
}
function requireAdmin(req: Request, res: import("express").Response) {
  if (isAdmin(req)) return true;
  res.status(401).json({ error: "Admin authentication required." });
  return false;
}
function loginRateLimit(req: Request, res: import("express").Response, next: import("express").NextFunction) {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (entry && entry.resetAt > now && entry.count >= LOGIN_MAX_ATTEMPTS) {
    res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
    res.status(429).json({ error: "Too many admin login attempts. Try again in 15 minutes." });
    return;
  }
  if (!entry || entry.resetAt <= now) loginAttempts.set(key, { count: 0, resetAt: now + LOGIN_WINDOW_MS });
  next();
}
function recordFailedLogin(req: Request) {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry || entry.resetAt <= now) loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  else entry.count += 1;
}
function clearFailedLogins(req: Request) {
  loginAttempts.delete(req.ip || req.socket.remoteAddress || "unknown");
}

router.get("/admin/session", (req, res) => res.json({ authenticated: isAdmin(req) }));

router.post("/admin/login", loginRateLimit, (req, res) => {
  const expectedPassword = process.env.FITGENIE_ADMIN_PASSWORD;
  const sessionSecret = process.env.FITGENIE_ADMIN_SESSION_SECRET;
  const username = typeof req.body?.username === "string" ? req.body.username : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!expectedPassword || !sessionSecret) {
    res.status(503).json({ error: "Admin login is not configured." });
    return;
  }
  if (!safeEqual(username, "admin") || !safeEqual(password, expectedPassword)) {
    recordFailedLogin(req);
    res.status(401).json({ error: "Incorrect admin username or password." });
    return;
  }
  clearFailedLogins(req);
  res.cookie(COOKIE_NAME, createToken(sessionSecret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS * 1000,
  });
  res.json({ authenticated: true });
});

router.post("/admin/logout", (_req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL),
    sameSite: "lax",
    path: "/",
  });
  res.json({ authenticated: false });
});

router.get("/admin/overview", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [{ totalUsers }] = await db.select({ totalUsers: count() }).from(usersTable);
  const [{ totalWorkoutSessions }] = await db.select({ totalWorkoutSessions: count() }).from(workoutSessionsTable);
  const [{ totalProgressEntries }] = await db.select({ totalProgressEntries: count() }).from(progressTable);
  const [{ totalSavedPlans }] = await db.select({ totalSavedPlans: count() }).from(savedPlansTable);
  const activeRows = await db.select({ userId: workoutSessionsTable.userSessionId })
    .from(workoutSessionsTable).where(gte(workoutSessionsTable.createdAt, since));
  const activeUsersLast7Days = new Set(activeRows.map((row) => row.userId)).size;
  const recentUsers = await db.select({
    id: usersTable.id, email: usersTable.email, firstName: usersTable.firstName,
    lastName: usersTable.lastName, createdAt: usersTable.createdAt,
  }).from(usersTable).orderBy(desc(usersTable.createdAt)).limit(10);
  res.json({
    stats: { totalUsers, totalWorkoutSessions, totalProgressEntries, totalSavedPlans, activeUsersLast7Days },
    recentUsers: recentUsers.map((user) => ({ ...user, createdAt: user.createdAt?.toISOString() ?? null })),
  });
});

router.get("/admin/users", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 120) : "";
  const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const where = search
    ? or(ilike(usersTable.email, `%${search}%`), ilike(usersTable.firstName, `%${search}%`), ilike(usersTable.lastName, `%${search}%`))
    : undefined;
  const rows = await db.select({
    id: usersTable.id, email: usersTable.email, firstName: usersTable.firstName,
    lastName: usersTable.lastName, createdAt: usersTable.createdAt,
  }).from(usersTable).where(where).orderBy(desc(usersTable.createdAt)).limit(limit).offset(offset);
  const [{ total }] = await db.select({ total: count() }).from(usersTable).where(where);
  res.json({
    users: rows.map((user) => ({ ...user, createdAt: user.createdAt?.toISOString() ?? null })),
    total, limit, offset,
  });
});

export default router;
