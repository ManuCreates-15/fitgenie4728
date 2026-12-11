import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { ShieldCheck, Users, Dumbbell, LogOut, Loader2, LockKeyhole, Activity, ClipboardList, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type UserRow = { id: string; email: string | null; firstName: string | null; lastName: string | null; createdAt: string | null };
type Overview = {
  stats: { totalUsers: number; totalWorkoutSessions: number; totalProgressEntries: number; totalSavedPlans: number; activeUsersLast7Days: number };
  recentUsers: UserRow[];
};
type UserList = { users: UserRow[]; total: number; limit: number; offset: number };

export default function Admin() {
  const [, setLocation] = useLocation();
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<UserList | null>(null);
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);

  async function loadOverview() {
    const response = await fetch("/api/admin/overview", { credentials: "include" });
    if (response.status === 401) {
      setAuthenticated(false);
      setOverview(null);
      setUsers(null);
      return;
    }
    if (!response.ok) throw new Error("Unable to load the admin dashboard.");
    setOverview(await response.json());
    setAuthenticated(true);
  }

  async function loadUsers(nextOffset = offset, query = search) {
    const params = new URLSearchParams({ limit: "20", offset: String(nextOffset) });
    if (query.trim()) params.set("search", query.trim());
    const response = await fetch(`/api/admin/users?${params}`, { credentials: "include" });
    if (!response.ok) throw new Error("Unable to load registered users.");
    setUsers(await response.json());
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { credentials: "include" })
      .then((response) => response.json())
      .then(async (data) => {
        if (!active || !data.authenticated) return;
        await loadOverview();
        await loadUsers(0, "");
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
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Admin login failed.");
      setPassword("");
      await loadOverview();
      await loadUsers(0, "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally { setBusy(false); }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
    setAuthenticated(false);
    setOverview(null);
    setUsers(null);
    setLocation("/");
  }

  async function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOffset(0);
    try { await loadUsers(0, search); }
    catch (err) { setError(err instanceof Error ? err.message : "Search failed."); }
  }

  async function changePage(nextOffset: number) {
    setOffset(nextOffset);
    try { await loadUsers(nextOffset, search); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load users."); }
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

  const stats = overview?.stats;
  const statCards = [
    { label: "Registered users", value: stats?.totalUsers ?? 0, icon: Users },
    { label: "Active users · 7 days", value: stats?.activeUsersLast7Days ?? 0, icon: Activity },
    { label: "Workout sessions", value: stats?.totalWorkoutSessions ?? 0, icon: Dumbbell },
    { label: "Progress entries", value: stats?.totalProgressEntries ?? 0, icon: ClipboardList },
    { label: "Saved plans", value: stats?.totalSavedPlans ?? 0, icon: ClipboardList },
  ];

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-sm font-semibold uppercase tracking-widest text-primary">FitGenie AI</p><h1 className="text-3xl font-black">Admin Dashboard</h1><p className="text-sm text-muted-foreground">Platform overview and registered account management</p></div>
          <Button variant="outline" onClick={handleLogout}><LogOut className="mr-2 h-4 w-4" />Sign out</Button>
        </header>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((stat) => <Card key={stat.label} className="bg-card"><CardContent className="flex items-center gap-4 p-6"><div className="rounded-xl bg-primary/10 p-3 text-primary"><stat.icon className="h-6 w-6" /></div><div><p className="text-sm text-muted-foreground">{stat.label}</p><p className="text-3xl font-bold">{stat.value}</p></div></CardContent></Card>)}
        </section>
        <Card className="bg-card">
          <CardHeader><CardTitle>Registered users</CardTitle><CardDescription>Search and browse user accounts stored in the FitGenie database.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
              <Input aria-label="Search users" placeholder="Search by email or name" value={search} onChange={(e) => setSearch(e.target.value)} />
              <Button type="submit"><Search className="mr-2 h-4 w-4" />Search</Button>
            </form>
            {users?.users.length ? <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-border text-muted-foreground"><th className="py-3 pr-4">Name</th><th className="py-3 pr-4">Email</th><th className="py-3">Joined</th></tr></thead><tbody>{users.users.map((user) => <tr key={user.id} className="border-b border-border/60"><td className="py-3 pr-4">{[user.firstName, user.lastName].filter(Boolean).join(" ") || "—"}</td><td className="py-3 pr-4">{user.email || "—"}</td><td className="py-3">{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}</td></tr>)}</tbody></table></div> : <p className="py-8 text-center text-sm text-muted-foreground">No registered accounts match this search.</p>}
            <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>{users ? `Showing ${users.total === 0 ? 0 : users.offset + 1}–${Math.min(users.offset + users.users.length, users.total)} of ${users.total}` : "Loading users…"}</span>
              <div className="flex gap-2"><Button variant="outline" size="sm" disabled={!users || users.offset === 0} onClick={() => changePage(Math.max(0, offset - 20))}>Previous</Button><Button variant="outline" size="sm" disabled={!users || offset + 20 >= users.total} onClick={() => changePage(offset + 20)}>Next</Button></div>
            </div>
          </CardContent>
        </Card>
        <p className="text-xs text-muted-foreground">Admin access uses a signed, HTTP-only session cookie. User statistics and account records are read from the connected database.</p>
      </div>
    </main>
  );
}
