import { useEffect, useState } from "react";
import { Bookmark, Trash2, Loader2, Dumbbell, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAccessToken } from "@/lib/supabase-auth";

type SavedPlan = { id: string; planType: "workout" | "diet"; input: Record<string, unknown>; createdAt: string };

export default function SavedPlansPage() {
  const [plans, setPlans] = useState<SavedPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  async function loadPlans() {
    const token = await getAccessToken();
    if (!token) throw new Error("Please sign in again.");
    const response = await fetch("/api/plans", { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error("Could not load your saved plans.");
    setPlans(await response.json());
  }

  useEffect(() => {
    let active = true;
    loadPlans().catch((err) => { if (active) setError(err instanceof Error ? err.message : "Could not load saved plans."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function removePlan(id: string) {
    const token = await getAccessToken();
    if (!token) { setError("Please sign in again."); return; }
    const response = await fetch(`/api/plans/${encodeURIComponent(id)}`, {
      method: "DELETE", headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) { setError("Could not delete this plan."); return; }
    setPlans((current) => current.filter((plan) => plan.id !== id));
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6 md:p-10">
      <header><h1 className="flex items-center gap-3 text-4xl font-black uppercase tracking-tight"><Bookmark className="h-9 w-9 text-primary" /> Saved Plans</h1><p className="mt-2 text-muted-foreground">Your workout and Indian diet plans, saved to your account.</p></header>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {loading ? <div className="grid min-h-[30vh] place-items-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div> :
        plans.length === 0 ? <Card className="bg-card"><CardContent className="py-12 text-center"><Bookmark className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" /><p className="font-semibold">No saved plans yet</p><p className="mt-1 text-sm text-muted-foreground">Generate a workout or diet plan and it will appear here.</p></CardContent></Card> :
        <div className="space-y-4">{plans.map((plan) => {
          const isWorkout = plan.planType === "workout";
          return <Card key={plan.id} className="bg-card"><CardHeader className="flex flex-row items-start justify-between gap-4"><div className="flex items-start gap-3"><div className="rounded-xl bg-primary/10 p-3 text-primary">{isWorkout ? <Dumbbell className="h-5 w-5" /> : <Utensils className="h-5 w-5" />}</div><div><CardTitle>{isWorkout ? "Workout plan" : "Indian diet plan"}</CardTitle><CardDescription>{new Date(plan.createdAt).toLocaleString()}</CardDescription><p className="mt-2 text-sm text-muted-foreground">{String(plan.input.goal ?? plan.input.dietType ?? "Personalized plan").replaceAll("_", " ")}</p></div></div><Button variant="ghost" size="icon" aria-label="Delete saved plan" onClick={() => void removePlan(plan.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></CardHeader><CardContent><Button variant="outline" size="sm" onClick={() => setExpanded(expanded === plan.id ? null : plan.id)}>{expanded === plan.id ? "Hide plan data" : "View saved plan data"}</Button>{expanded === plan.id && <pre className="mt-4 max-h-96 overflow-auto rounded-lg bg-muted p-4 text-xs whitespace-pre-wrap">{JSON.stringify(plan, null, 2)}</pre>}</CardContent></Card>;
        })}</div>}
    </div>
  );
}
