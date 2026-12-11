import { readAuthSession } from "@/lib/supabase-auth";

export function getSessionId(): string {
  return readAuthSession()?.user?.id ?? "";
}

export function saveWorkoutInput(input: any) {
  localStorage.setItem("fitgenie_workout_input", JSON.stringify(input));
}

export function getWorkoutInput(): any | null {
  const data = localStorage.getItem("fitgenie_workout_input");
  if (data) {
    try { return JSON.parse(data); } catch { return null; }
  }
  return null;
}
