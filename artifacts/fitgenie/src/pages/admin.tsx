import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { ShieldCheck, Users, Dumbbell, LogOut, Loader2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Overview = {
  stats: { totalUsers: number; totalWorkoutSessions: number };
  recentUsers: { id: string; email: string | null; firstName: string | null; lastName: string | null; createdAt: string | null }[];
};

export default function Admin() {
  const [, setLocation] = useLocation();
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [overview, setOverview] = useState<Overview | null>(null);

  async function loadOverview() {
    const response = await fetch("/api/admin/overview", { credentials: "include" });
    if (response.status === 401) {
      setAuthenticated(false);
      setOverview(null);
      return;
    }
    if (!response.ok) throw new Error("Unable to load the admin dashboard.");
    setOverview(await response.json());
    setAuthenticated(true);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { credentials: "include" })
      .then((response) => response.json())
      .then(async (data) => {
        if (!active) return;
        if (data.authenticated) await loadOverview();
      })
      .catch(() => { if (active) setError("Could not connect to the server. Please refresh and try again."); })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Admin login failed.");
      setPassword("");
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
    setAuthenticated(false);
    setOverview(null);
    setLocation("/");
  }

  if (checking) return <div className="min-h-screen grid place-items-center bg-background"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>;

  if (!authenticated) {
    return (
      <main className="min-h-screen grid place-items-center bg-background p-4">
        <Card className="w-full max-w-md border-border bg-card">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><ShieldCheck className="h-7 w-7" /></div>
            <CardTitle className="text-2xl">FitGenie Admin</CardTitle>
            <CardDescription>Secure administrator sign in</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2"><label className="text-sm font-medium" htmlFor="admin-username">Username</label><Input id="admin-username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required /></div>
              <div className="space-y-2"><label className="text-sm font-medium" htmlFor="admin-password">Password</label><Input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={busy} className="w-full">{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LockKeyhole className="mr-2 h-4 w-4" />}Sign in as admin</Button>
            </form>
            <button onClick={() => setLocation("/")} className="mt-5 w-full text-sm text-muted-foreground hover:text-foreground">Back to FitGenie</button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-sm font-semibold uppercase tracking-widest text-primary">FitGenie AI</p><h1 className="text-3xl font-black">Admin Dashboard</h1><p className="text-sm text-muted-foreground">Platform overview and registered accounts</p></div>
          <Button variant="outline" onClick={handleLogout}><LogOut className="mr-2 h-4 w-4" />Sign out</Button>
        </header>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <section className="grid gap-4 sm:grid-cols-2">
          <Card className="bg-card"><CardContent className="flex items-center gap-4 p-6"><div className="rounded-xl bg-primary/10 p-3 text-primary"><Users className="h-6 w-6" /></div><div><p className="text-sm text-muted-foreground">Registered accounts</p><p className="text-3xl font-bold">{overview?.stats.totalUsers ?? 0}</p></div></CardContent></Card>
          <Card className="bg-card"><CardContent className="flex items-center gap-4 p-6"><div className="rounded-xl bg-primary/10 p-3 text-primary"><Dumbbell className="h-6 w-6" /></div><div><p className="text-sm text-muted-foreground">Workout sessions logged</p><p className="text-3xl font-bold">{overview?.stats.totalWorkoutSessions ?? 0}</p></div></CardContent></Card>
        </section>
        <Card className="bg-card">
          <CardHeader><CardTitle>Recent registered users</CardTitle><CardDescription>Latest 10 accounts currently stored in the FitGenie database.</CardDescription></CardHeader>
          <CardContent>
            {overview?.recentUsers.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-border text-muted-foreground"><th className="py-3 pr-4">Name</th><th className="py-3 pr-4">Email</th><th className="py-3">Joined</th></tr></thead><tbody>{overview.recentUsers.map((user) => <tr key={user.id} className="border-b border-border/60"><td className="py-3 pr-4">{[user.firstName, user.lastName].filter(Boolean).join(" ") || "—"}</td><td className="py-3 pr-4">{user.email || "—"}</td><td className="py-3">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}</td></tr>)}</tbody></table></div> : <p className="py-8 text-center text-sm text-muted-foreground">No registered accounts are stored yet.</p>}
          </CardContent>
        </Card>
        <p className="text-xs text-muted-foreground">Admin access is protected by a server-side session. User and activity data appears here only when it is saved in the connected database.</p>
      </div>
    </main>
  );
}
