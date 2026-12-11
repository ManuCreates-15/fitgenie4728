import { useState, type FormEvent } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AuthPanel() {
  const { user, isLoading, login, register, logout } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "register") {
        const result = await register(email.trim(), password, fullName.trim());
        setMessage(result.needsEmailConfirmation ? "Account created. Check your email and confirm your address, then sign in." : "Your FitGenie account is ready.");
      } else { await login(email.trim(), password); setMessage("Signed in successfully."); }
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to authenticate. Please try again."); }
    finally { setBusy(false); }
  }

  if (isLoading) return <p className="text-xs text-muted-foreground">Checking your account…</p>;
  if (user) return <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/20 bg-card/80 px-4 py-3"><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Signed in</p><p className="truncate text-xs text-muted-foreground">{user.email}</p></div><Button type="button" variant="outline" size="sm" onClick={() => void logout()}>Sign out</Button></div>;

  return <Card className="border-primary/20 bg-card/90 backdrop-blur"><CardHeader className="pb-3"><CardTitle className="text-lg">{mode === "register" ? "Create your FitGenie account" : "Welcome back"}</CardTitle><CardDescription>Sign in to save your plans, workout history and progress securely.</CardDescription><div className="flex gap-2 pt-2"><Button type="button" size="sm" variant={mode === "register" ? "default" : "outline"} onClick={() => { setMode("register"); setMessage(""); setError(""); }}>Create account</Button><Button type="button" size="sm" variant={mode === "login" ? "default" : "outline"} onClick={() => { setMode("login"); setMessage(""); setError(""); }}>Sign in</Button></div></CardHeader><CardContent><form onSubmit={submit} className="space-y-3">{mode === "register" && <Input autoComplete="name" placeholder="Full name" value={fullName} onChange={e => setFullName(e.target.value)} required />}<Input type="email" autoComplete="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} required /><Input type="password" autoComplete={mode === "register" ? "new-password" : "current-password"} placeholder="Password (at least 6 characters)" value={password} onChange={e => setPassword(e.target.value)} minLength={6} required />{error && <p role="alert" className="text-sm text-destructive">{error}</p>}{message && <p role="status" className="text-sm text-primary">{message}</p>}<Button className="w-full" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "register" ? "Create account" : "Sign in"}</Button></form></CardContent></Card>;
}
