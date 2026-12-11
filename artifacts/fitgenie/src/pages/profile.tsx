import { useEffect, useState } from "react";
import { UserRound, Save, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAccessToken } from "@/lib/supabase-auth";

type Profile = {
  displayName: string;
  heightCm: string;
  weightKg: string;
  age: string;
  gender: string;
  fitnessGoal: string;
  experienceLevel: string;
  workoutDaysPerWeek: string;
  dietType: string;
  dailyBudget: string;
};

const emptyProfile: Profile = {
  displayName: "", heightCm: "", weightKg: "", age: "", gender: "",
  fitnessGoal: "", experienceLevel: "", workoutDaysPerWeek: "", dietType: "", dailyBudget: "",
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("Please sign in again.");
        const response = await fetch("/api/profile", { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error("Could not load your profile.");
        const data = await response.json();
        if (!active || !data.profile) return;
        const p = data.profile;
        setProfile({
          displayName: p.displayName ?? "",
          heightCm: p.heightCm?.toString() ?? "",
          weightKg: p.weightKg?.toString() ?? "",
          age: p.age?.toString() ?? "",
          gender: p.gender ?? "",
          fitnessGoal: p.fitnessGoal ?? "",
          experienceLevel: p.experienceLevel ?? "",
          workoutDaysPerWeek: p.workoutDaysPerWeek?.toString() ?? "",
          dietType: p.dietType ?? "",
          dailyBudget: p.dailyBudget ?? "",
        });
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : "Profile could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Your session expired. Please sign in again.");
      const numeric = (value: string) => value.trim() ? Number(value) : null;
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          displayName: profile.displayName || null,
          heightCm: numeric(profile.heightCm),
          weightKg: numeric(profile.weightKg),
          age: numeric(profile.age),
          gender: profile.gender || null,
          fitnessGoal: profile.fitnessGoal || null,
          experienceLevel: profile.experienceLevel || null,
          workoutDaysPerWeek: numeric(profile.workoutDaysPerWeek),
          dietType: profile.dietType || null,
          dailyBudget: profile.dailyBudget || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save your profile.");
      setMessage("Your profile has been saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your profile.");
    } finally { setSaving(false); }
  }

  if (loading) return <div className="min-h-[60vh] grid place-items-center"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 md:p-10">
      <header><h1 className="flex items-center gap-3 text-4xl font-black uppercase tracking-tight"><UserRound className="h-9 w-9 text-primary" /> My Profile</h1><p className="mt-2 text-muted-foreground">Manage the details used to personalize your fitness and nutrition plans.</p></header>
      <Card className="bg-card">
        <CardHeader><CardTitle>Personal fitness profile</CardTitle><CardDescription>Only your signed-in account can read or update these details.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={save} className="grid gap-5 sm:grid-cols-2">
            <label className="space-y-2 text-sm sm:col-span-2">Display name<Input value={profile.displayName} onChange={(e) => update("displayName", e.target.value)} maxLength={100} /></label>
            <label className="space-y-2 text-sm">Height (cm)<Input type="number" min="100" max="250" value={profile.heightCm} onChange={(e) => update("heightCm", e.target.value)} /></label>
            <label className="space-y-2 text-sm">Weight (kg)<Input type="number" min="30" max="300" step="0.1" value={profile.weightKg} onChange={(e) => update("weightKg", e.target.value)} /></label>
            <label className="space-y-2 text-sm">Age<Input type="number" min="13" max="100" value={profile.age} onChange={(e) => update("age", e.target.value)} /></label>
            <label className="space-y-2 text-sm">Gender<select className="h-10 w-full rounded-md border border-input bg-background px-3" value={profile.gender} onChange={(e) => update("gender", e.target.value)}><option value="">Not specified</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></label>
            <label className="space-y-2 text-sm">Fitness goal<select className="h-10 w-full rounded-md border border-input bg-background px-3" value={profile.fitnessGoal} onChange={(e) => update("fitnessGoal", e.target.value)}><option value="">Not specified</option><option value="muscle_gain">Build muscle</option><option value="fat_loss">Lose fat</option><option value="strength">Gain strength</option><option value="general_fitness">General fitness</option></select></label>
            <label className="space-y-2 text-sm">Experience<select className="h-10 w-full rounded-md border border-input bg-background px-3" value={profile.experienceLevel} onChange={(e) => update("experienceLevel", e.target.value)}><option value="">Not specified</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
            <label className="space-y-2 text-sm">Workout days per week<Input type="number" min="2" max="7" value={profile.workoutDaysPerWeek} onChange={(e) => update("workoutDaysPerWeek", e.target.value)} /></label>
            <label className="space-y-2 text-sm">Diet preference<select className="h-10 w-full rounded-md border border-input bg-background px-3" value={profile.dietType} onChange={(e) => update("dietType", e.target.value)}><option value="">Not specified</option><option value="vegetarian">Vegetarian</option><option value="eggetarian">Eggetarian</option><option value="non_vegetarian">Non-vegetarian</option></select></label>
            <label className="space-y-2 text-sm">Daily food budget<select className="h-10 w-full rounded-md border border-input bg-background px-3" value={profile.dailyBudget} onChange={(e) => update("dailyBudget", e.target.value)}><option value="">Not specified</option><option value="low">Budget-friendly</option><option value="medium">Moderate</option><option value="high">Flexible</option></select></label>
            {message && <p role="status" className="text-sm text-muted-foreground sm:col-span-2">{message}</p>}
            <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Save profile</Button></div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
