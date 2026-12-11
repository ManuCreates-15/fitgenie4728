const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const STORAGE_KEY = "fitgenie_auth_session";

export interface FitGenieUser {
  id: string;
  email?: string;
  user_metadata?: { first_name?: string; last_name?: string; full_name?: string };
}

export interface FitGenieSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: FitGenieUser;
}

function config() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("Authentication is not configured. Add the Supabase URL and publishable key to the Vercel environment.");
  }
  return { url: SUPABASE_URL.replace(/\/$/, ""), key: SUPABASE_ANON_KEY };
}

export function readAuthSession(): FitGenieSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) as FitGenieSession : null;
  } catch {
    return null;
  }
}

function saveAuthSession(session: FitGenieSession | null, notify = true) {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(STORAGE_KEY);
  if (notify) window.dispatchEvent(new Event("fitgenie-auth-change"));
}

async function authRequest(path: string, body?: unknown, token?: string) {
  const { url, key } = config();
  const response = await fetch(`${url}/auth/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.msg || data.message || data.error_description || data.error || "Authentication failed.");
  }
  return data;
}

export async function signIn(email: string, password: string) {
  const data = await authRequest("token?grant_type=password", { email, password });
  const session = { ...data, expires_at: Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600) } as FitGenieSession;
  saveAuthSession(session);
  return session.user;
}

export async function signUp(email: string, password: string, fullName: string) {
  const data = await authRequest(`signup?redirect_to=${encodeURIComponent(window.location.origin)}`, {
    email,
    password,
    data: { full_name: fullName, first_name: fullName.trim().split(/\s+/)[0] || "" },
  });
  if (data.access_token && data.user) {
    saveAuthSession({
      ...data,
      expires_at: Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600),
    } as FitGenieSession);
  }
  return { user: data.user as FitGenieUser, needsEmailConfirmation: !data.access_token };
}

export async function signOut() {
  const session = readAuthSession();
  if (session?.access_token) {
    try { await authRequest("logout", {}, session.access_token); } catch { /* Local sign-out still completes. */ }
  }
  saveAuthSession(null);
}

let refreshInFlight: Promise<string | null> | null = null;

export async function getAccessToken(): Promise<string | null> {
  let session = readAuthSession();
  if (!session) return null;
  if (session.expires_at > Math.floor(Date.now() / 1000) + 60) return session.access_token;
  if (!session.refresh_token) {
    saveAuthSession(null);
    return null;
  }
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const data = await authRequest("token?grant_type=refresh_token", { refresh_token: session!.refresh_token });
        const refreshed = {
          ...data,
          expires_at: Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600),
        } as FitGenieSession;
        saveAuthSession(refreshed, false);
        return refreshed.access_token;
      } catch {
        saveAuthSession(null);
        return null;
      }
    })();
  }
  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

export async function getCurrentUser(): Promise<FitGenieUser | null> {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    return await authRequest("user", undefined, token) as FitGenieUser;
  } catch {
    saveAuthSession(null);
    return null;
  }
}
