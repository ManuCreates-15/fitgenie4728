import { Router, type Request, type Response } from "express";
import { createHmac, timingSafeEqual } from "node:crypto";
import { count, desc } from "drizzle-orm";
import { db, usersTable, workoutSessionsTable } from "@workspace/db";

const router = Router();
const COOKIE_NAME = "fitgenie_admin";
const SESSION_SECONDS = 8 * 60 * 60;

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const left = createHmac("sha256", "fitgenie-compare").update(a).digest();
  const right = createHmac("sha256", "fitgenie-compare").update(b).digest();
  return timingSafeEqual(left, right);
}

function createToken(secret: string) {
  const payload = Buffer.from(JSON.stringify({ role: "admin", exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })).toString("base64url");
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
  } catch {
    return false;
  }
}

router.get("/admin/session", (req, res) => {
  res.json({ authenticated: isAdmin(req) });
});

router.post("/admin/login", (req, res) => {
  const expectedPassword = process.env.FITGENIE_ADMIN_PASSWORD;
  const sessionSecret = process.env.FITGENIE_ADMIN_SESSION_SECRET;
  const username = typeof req.body?.username === "string" ? req.body.username : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!expectedPassword || !sessionSecret) {
    res.status(503).json({ error: "Admin login is not configured yet. Add the two admin environment variables in Vercel." });
    return;
  }
  if (!safeEqual(username, "admin") || !safeEqual(password, expectedPassword)) {
    res.status(401).json({ error: "Incorrect admin username or password." });
    return;
  }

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
  res.clearCookie(COOKIE_NAME, { httpOnly: true, secure: process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL), sameSite: "lax", path: "/" });
  res.json({ authenticated: false });
});

router.get("/admin/overview", async (req, res) => {
  if (!isAdmin(req)) {
    res.status(401).json({ error: "Admin authentication required." });
    return;
  }

  const [{ totalUsers }] = await db.select({ totalUsers: count() }).from(usersTable);
  const [{ totalWorkoutSessions }] = await db.select({ totalWorkoutSessions: count() }).from(workoutSessionsTable);
  const recentUsers = await db.select({
    id: usersTable.id,
    email: usersTable.email,
    firstName: usersTable.firstName,
    lastName: usersTable.lastName,
    createdAt: usersTable.createdAt,
  }).from(usersTable).orderBy(desc(usersTable.createdAt)).limit(10);

  res.json({
    stats: { totalUsers, totalWorkoutSessions },
    recentUsers: recentUsers.map((user) => ({ ...user, createdAt: user.createdAt?.toISOString() ?? null })),
  });
});

export default router;
