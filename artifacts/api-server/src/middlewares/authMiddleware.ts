import { type Request, type Response, type NextFunction } from "express";
import type { AuthUser } from "@workspace/api-zod";
import { db, usersTable } from "@workspace/db";

declare global {
  namespace Express {
    interface User extends AuthUser {}
    interface Request {
      isAuthenticated(): this is AuthedRequest;
      user?: User | undefined;
    }
    export interface AuthedRequest { user: User; }
  }
}

function requiresAccount(path: string) {
  return path.startsWith("/api/progress") ||
    /^\/api\/workout\/(sessions|volume|prs|streak)(\/|$)/.test(path);
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction) {
  req.isAuthenticated = function (this: Request) { return this.user != null; } as Request["isAuthenticated"];
  const authorization = req.headers.authorization;
  if (authorization?.startsWith("Bearer ")) {
    const supabaseUrl = process.env.SUPABASE_URL;
    const anonKey = process.env.SUPABASE_ANON_KEY;
    if (supabaseUrl && anonKey) {
      try {
        const response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`, {
          headers: { apikey: anonKey, Authorization: authorization },
        });
        if (response.ok) {
          const authUser = await response.json() as {
            id: string; email?: string; user_metadata?: Record<string, unknown>;
          };
          if (authUser.id) {
            const metadata = authUser.user_metadata ?? {};
            const fullName = typeof metadata.full_name === "string" ? metadata.full_name : "";
            const firstName = typeof metadata.first_name === "string" ? metadata.first_name : fullName.split(/\s+/)[0] || null;
            const lastName = fullName.split(/\s+/).slice(1).join(" ") || null;
            const [user] = await db.insert(usersTable).values({
              id: authUser.id,
              email: authUser.email ?? null,
              firstName,
              lastName,
              profileImageUrl: null,
            }).onConflictDoUpdate({
              target: usersTable.id,
              set: { email: authUser.email ?? null, firstName, lastName, updatedAt: new Date() },
            }).returning();
            req.user = {
              id: user.id,
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
              profileImageUrl: user.profileImageUrl,
            };
          }
        }
      } catch (error) {
        req.log?.error({ err: error }, "Supabase token verification failed");
      }
    } else {
      req.log?.error("Supabase authentication environment is not configured");
    }
  }

  if (requiresAccount(req.path) && !req.user) {
    res.status(401).json({ error: "Please sign in to access your personal FitGenie data." });
    return;
  }

  // The authenticated Supabase user ID is authoritative; never trust client-supplied owner IDs.
  if (req.user) {
    const query = req.query as Record<string, unknown>;
    query.userSessionId = req.user.id;
    query.sessionId = req.user.id;
    if (req.body && typeof req.body === "object") {
      req.body.userSessionId = req.user.id;
      req.body.sessionId = req.user.id;
    }
  }
  next();
}
