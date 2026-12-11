import { useLocation } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Dumbbell, ArrowRight, Flame, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { saveWorkoutInput, getSessionId } from "@/lib/session";
import { useGetWorkoutStreak, getGetWorkoutStreakQueryKey } from "@workspace/api-client-react";
import { AuthPanel } from "@/components/auth-panel";
import { useAuth } from "@/hooks/use-auth";
import { getAccessToken } from "@/lib/supabase-auth";

const formSchema = z.object({
  goal: z.enum(["muscle_gain", "fat_loss", "strength", "general_fitness"]),
  weightKg: z.coerce.number().min(30).max(300),
  heightCm: z.coerce.number().min(100).max(250),
  age: z.coerce.number().min(13).max(100),
  gender: z.enum(["male", "female"]),
  experienceLevel: z.enum(["beginner", "intermediate", "advanced"]),
  workoutDaysPerWeek: z.coerce.number().min(2).max(7),
});

function GymBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" style={{ backgroundColor: "#0d0d0f" }}>
      <div
        className="absolute inset-0 z-10"
        style={{ background: "radial-gradient(ellipse 60% 60% at 50% 50%, transparent 20%, rgba(13,13,15,0.85) 70%, #0d0d0f 100%)" }}
      />

      {/* Dumbbell — top left */}
      <svg
        className="absolute -left-16 top-12 opacity-[0.06] -rotate-12"
        style={{ width: "420px", height: "420px" }}
        viewBox="0 0 100 40"
        fill="white"
      >
        <rect x="0" y="16" width="8" height="8" rx="1" />
        <rect x="0" y="12" width="8" height="4" rx="1" />
        <rect x="0" y="24" width="8" height="4" rx="1" />
        <rect x="8" y="18" width="6" height="4" rx="1" />
        <rect x="14" y="19" width="72" height="2" rx="1" />
        <rect x="86" y="18" width="6" height="4" rx="1" />
        <rect x="92" y="16" width="8" height="8" rx="1" />
        <rect x="92" y="12" width="8" height="4" rx="1" />
        <rect x="92" y="24" width="8" height="4" rx="1" />
      </svg>

      {/* Barbell — top right diagonal */}
      <svg
        className="absolute -right-32 -top-16 opacity-[0.05] rotate-45"
        style={{ width: "500px", height: "500px" }}
        viewBox="0 0 120 24"
        fill="white"
      >
        <rect x="0" y="10" width="120" height="4" rx="2" />
        <rect x="12" y="4" width="6" height="16" rx="2" />
        <rect x="18" y="2" width="6" height="20" rx="2" />
        <rect x="96" y="2" width="6" height="20" rx="2" />
        <rect x="102" y="4" width="6" height="16" rx="2" />
      </svg>

      {/* Kettlebell — bottom right */}
      <svg
        className="absolute -right-8 -bottom-16 rotate-12 opacity-[0.07]"
        style={{ width: "380px", height: "380px", color: "rgba(255,69,0,0.6)" }}
        viewBox="0 0 60 72"
        fill="currentColor"
      >
        <path d="M30 2 C20 2 14 8 14 16 C14 20 16 24 20 27 L16 36 C12 44 10 52 10 56 C10 65 19 70 30 70 C41 70 50 65 50 56 C50 52 48 44 44 36 L40 27 C44 24 46 20 46 16 C46 8 40 2 30 2 Z" />
        <circle cx="30" cy="14" r="7" fill="#0d0d0f" />
        <path d="M28 8 Q30 4 32 8" stroke="white" strokeWidth="2" fill="none" opacity="0.4" />
      </svg>

      {/* Weight plate — bottom left */}
      <svg
        className="absolute -left-20 -bottom-20 opacity-[0.05]"
        style={{ width: "340px", height: "340px" }}
        viewBox="0 0 100 100"
        fill="white"
      >
        <circle cx="50" cy="50" r="48" />
        <circle cx="50" cy="50" r="38" fill="#0d0d0f" />
        <circle cx="50" cy="50" r="30" />
        <circle cx="50" cy="50" r="22" fill="#0d0d0f" />
        <circle cx="50" cy="50" r="8" />
        <circle cx="50" cy="50" r="5" fill="#0d0d0f" />
      </svg>

      {/* Small dumbbell — center right edge */}
      <svg
        className="absolute right-0 top-1/2 -translate-y-1/2 opacity-[0.04] rotate-90"
        style={{ width: "260px", height: "260px" }}
        viewBox="0 0 100 40"
        fill="white"
      >
        <rect x="0" y="16" width="8" height="8" rx="1" />
        <rect x="0" y="12" width="8" height="4" rx="1" />
        <rect x="0" y="24" width="8" height="4" rx="1" />
        <rect x="8" y="18" width="6" height="4" rx="1" />
        <rect x="14" y="19" width="72" height="2" rx="1" />
        <rect x="86" y="18" width="6" height="4" rx="1" />
        <rect x="92" y="16" width="8" height="8" rx="1" />
        <rect x="92" y="12" width="8" height="4" rx="1" />
        <rect x="92" y="24" width="8" height="4" rx="1" />
      </svg>
    </div>
  );
}

export default function Home() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const sessionId = getSessionId();

  const { data: streakData } = useGetWorkoutStreak(
    { userSessionId: sessionId },
    {
      query: {
        enabled: !!sessionId,
        queryKey: getGetWorkoutStreakQueryKey({ userSessionId: sessionId }),
      },
    }
  );

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      goal: "muscle_gain",
      weightKg: 75,
      heightCm: 175,
      age: 25,
      gender: "male",
      experienceLevel: "beginner",
      workoutDaysPerWeek: 4,
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!isAuthenticated) return;
    saveWorkoutInput(values);
    const token = await getAccessToken();
    if (token) {
      try {
        await fetch("/api/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            heightCm: values.heightCm,
            weightKg: values.weightKg,
            age: values.age,
            gender: values.gender,
            fitnessGoal: values.goal,
            experienceLevel: values.experienceLevel,
            workoutDaysPerWeek: values.workoutDaysPerWeek,
          }),
        });
      } catch {
        // The workout flow remains available if profile syncing is temporarily unavailable.
      }
    }
    setLocation("/plan");
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <GymBackground />

      <div className="flex-1 flex items-center justify-center p-4 relative z-20">
        <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-12 items-center">

          {/* Left: Hero + Streak */}
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary text-primary text-sm font-semibold tracking-wide uppercase border border-primary/20">
              <Dumbbell className="w-4 h-4" />
              FitGenie AI
            </div>

            <h1 className="text-5xl md:text-7xl font-display font-black leading-[1.05] text-foreground tracking-tight">
              BUILD YOUR <br />
              <span className="text-primary">ULTIMATE</span>
              <br />PHYSIQUE.
            </h1>

            <p className="text-lg text-muted-foreground leading-relaxed max-w-md">
              No generic templates. Get a hyper-personalized, science-backed workout plan built specifically for your goals, body, and schedule.
            </p>
            <div className="max-w-md"><AuthPanel /></div>

            {/* Streak Widget */}
            {streakData && (
              <div className="bg-card/50 border border-white/5 rounded-2xl p-5 space-y-4 backdrop-blur-sm max-w-md">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex items-center justify-center w-12 h-12 rounded-xl"
                      style={{
                        background: streakData.currentStreak > 0 ? "rgba(255,69,0,0.15)" : "rgba(255,255,255,0.05)",
                        color: streakData.currentStreak > 0 ? "#ff4500" : "var(--muted-foreground)",
                      }}
                    >
                      <Flame className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-display font-bold" style={{ color: streakData.currentStreak > 0 ? "#ff4500" : "var(--foreground)" }}>
                          {streakData.currentStreak}
                        </span>
                        <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                          Week Streak
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{streakData.motivationalMessage}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1.5 justify-end">
                      <Trophy className="w-4 h-4 text-muted-foreground" />
                      <span className="text-xl font-display font-bold">{streakData.totalWorkouts}</span>
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Total Workouts
                    </span>
                  </div>
                </div>

                {/* Weekly history dots */}
                <div className="flex items-center gap-1 pt-2 border-t border-white/5">
                  {streakData.weeklyHistory?.slice(0, 12).map((week, i) => (
                    <div
                      key={i}
                      title={week.weekLabel}
                      className="flex-1 h-2 rounded-full"
                      style={{
                        background: week.hasWorkout ? "#ff4500" : "rgba(255,255,255,0.1)",
                        boxShadow: week.hasWorkout ? "0 0 6px rgba(255,69,0,0.4)" : "none",
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Plan Form */}
          <Card className="border-border bg-card/80 backdrop-blur-xl shadow-2xl">
            <CardHeader>
              <CardTitle className="font-display text-2xl">Configure Your Plan</CardTitle>
              <CardDescription>Tell us about yourself to generate your custom split.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="goal"
                      render={({ field }) => (
                        <FormItem className="col-span-2">
                          <FormLabel>Primary Goal</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a goal" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="muscle_gain">Build Muscle</SelectItem>
                              <SelectItem value="fat_loss">Lose Fat</SelectItem>
                              <SelectItem value="strength">Gain Strength</SelectItem>
                              <SelectItem value="general_fitness">General Fitness</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="weightKg"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Weight (kg)</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="heightCm"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Height (cm)</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="age"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Age</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select gender" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="female">Female</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="experienceLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Experience</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Experience level" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="beginner">Beginner</SelectItem>
                              <SelectItem value="intermediate">Intermediate</SelectItem>
                              <SelectItem value="advanced">Advanced</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="workoutDaysPerWeek"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Days / Week</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value.toString()}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Days per week" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {[2, 3, 4, 5, 6, 7].map((days) => (
                                <SelectItem key={days} value={days.toString()}>
                                  {days} Days
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <Button type="submit" disabled={!isAuthenticated} className="w-full h-12 text-lg font-bold mt-4 shadow-[0_0_20px_rgba(255,69,0,0.4)]">
                    {isAuthenticated ? "GENERATE PLAN" : "SIGN IN TO GENERATE"} <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
