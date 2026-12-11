import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { Dumbbell, Activity, Flame, Info, CheckCircle2, ChevronRight, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { getWorkoutInput } from "@/lib/session";
import { getAccessToken } from "@/lib/supabase-auth";
import {
  useGenerateWorkoutPlan,
  useCalculateBmi,
  useCalculateCalories,
} from "@workspace/api-client-react";

export default function Plan() {
  const [input, setInput] = useState<any>(null);
  
  const generateWorkout = useGenerateWorkoutPlan();
  const calculateBmi = useCalculateBmi();
  const calculateCalories = useCalculateCalories();

  useEffect(() => {
    const savedInput = getWorkoutInput();
    if (savedInput) {
      setInput(savedInput);
      
      // Fire off the mutations to get the data
      generateWorkout.mutate({ data: savedInput });
      
      calculateBmi.mutate({ 
        data: { weightKg: savedInput.weightKg, heightCm: savedInput.heightCm } 
      });
      
      calculateCalories.mutate({
        data: {
          weightKg: savedInput.weightKg,
          heightCm: savedInput.heightCm,
          age: savedInput.age,
          gender: savedInput.gender,
          activityLevel: "moderately_active", // default guess based on training
          goal: savedInput.goal,
        }
      });
    }
  }, []);

  const savedPlanSignature = useRef<string | null>(null);
  useEffect(() => {
    if (!input || !generateWorkout.data) return;
    const signature = JSON.stringify(generateWorkout.data);
    if (savedPlanSignature.current === signature) return;
    savedPlanSignature.current = signature;
    void (async () => {
      const token = await getAccessToken();
      if (!token) return;
      const response = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ planType: "workout", input, result: generateWorkout.data }),
      });
      if (!response.ok) savedPlanSignature.current = null;
    })().catch(() => { savedPlanSignature.current = null; });
  }, [generateWorkout.data, input]);

  if (!input) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] p-4 text-center">
        <AlertTriangle className="w-16 h-16 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-display font-bold mb-2">No Profile Found</h2>
        <p className="text-muted-foreground mb-6 max-w-md">
          We need your stats to generate a personalized workout plan. Let's get that set up.
        </p>
        <Link href="/">
          <Button size="lg" className="shadow-[0_0_15px_rgba(255,69,0,0.4)]">
            Create Profile
          </Button>
        </Link>
      </div>
    );
  }

  const isLoading = generateWorkout.isPending || calculateBmi.isPending || calculateCalories.isPending;
  const isError = generateWorkout.isError || calculateBmi.isError || calculateCalories.isError;

  if (isLoading) {
    return (
      <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8">
        <div className="space-y-4">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-6 w-96" />
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-[400px] rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError) {
    const errorMessage = (error: unknown) =>
      error instanceof Error ? error.message : "An unexpected request error occurred.";
    return (
      <div className="p-6 text-center max-w-2xl mx-auto space-y-4">
        <p className="text-destructive font-bold text-xl">Failed to generate your plan.</p>
        <p className="text-sm text-muted-foreground">
          The details below identify which request failed. Your account is still signed in.
        </p>
        {generateWorkout.isError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-left">
            <p className="font-semibold">Workout plan</p>
            <p className="text-sm break-words">{errorMessage(generateWorkout.error)}</p>
          </div>
        )}
        {calculateBmi.isError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-left">
            <p className="font-semibold">BMI calculation</p>
            <p className="text-sm break-words">{errorMessage(calculateBmi.error)}</p>
          </div>
        )}
        {calculateCalories.isError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-left">
            <p className="font-semibold">Calorie calculation</p>
            <p className="text-sm break-words">{errorMessage(calculateCalories.error)}</p>
          </div>
        )}
        <Button
          onClick={() => {
            if (input) {
              generateWorkout.mutate({ data: input });
              calculateBmi.mutate({ data: { weightKg: input.weightKg, heightCm: input.heightCm } });
              calculateCalories.mutate({
                data: {
                  weightKg: input.weightKg,
                  heightCm: input.heightCm,
                  age: input.age,
                  gender: input.gender,
                  activityLevel: "moderately_active",
                  goal: input.goal,
                },
              });
            }
          }}
        >
          Try again
        </Button>
      </div>
    );
  }

  const plan = generateWorkout.data;
  const bmi = calculateBmi.data;
  const calories = calculateCalories.data;

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-10 pb-20">
      <header className="space-y-2">
        <h1 className="text-4xl md:text-5xl font-display font-black uppercase tracking-tight">Your Protocol</h1>
        <p className="text-lg text-muted-foreground">
          Calculated for <span className="font-bold text-foreground">{input.weightKg}kg</span>, targeting <span className="font-bold text-primary">{input.goal.replace("_", " ")}</span>.
        </p>
      </header>

      {/* Metrics Row */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="bg-card border-border shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2 uppercase tracking-wider">
              <Activity className="w-4 h-4 text-primary" /> Body Mass Index
            </CardTitle>
          </CardHeader>
          <CardContent>
            {bmi && (
              <>
                <div className="text-4xl font-display font-black mb-1">{bmi.bmi}</div>
                <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-secondary text-primary">
                  {bmi.category}
                </div>
                <p className="text-sm text-muted-foreground mt-4 leading-relaxed">
                  {bmi.advice}
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border shadow-md md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2 uppercase tracking-wider">
              <Flame className="w-4 h-4 text-orange-500" /> Nutrition Targets
            </CardTitle>
          </CardHeader>
          <CardContent>
            {calories && (
              <div className="grid md:grid-cols-2 gap-8">
                <div>
                  <div className="text-4xl font-display font-black mb-1 text-orange-500">{calories.targetCalories}</div>
                  <div className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Daily Kcal Target</div>
                  <p className="text-sm text-muted-foreground mt-4 leading-relaxed">
                    {calories.goalAdjustment}
                  </p>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-blue-400">Protein</span>
                      <span className="font-bold">{calories.protein}g</span>
                    </div>
                    <Progress value={(calories.protein / (calories.protein + calories.carbs + calories.fat)) * 100} className="h-2 bg-secondary" style={{ "--progress-background": "217 91% 60%" } as any} />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-green-400">Carbs</span>
                      <span className="font-bold">{calories.carbs}g</span>
                    </div>
                    <Progress value={(calories.carbs / (calories.protein + calories.carbs + calories.fat)) * 100} className="h-2 bg-secondary" style={{ "--progress-background": "160 84% 39%" } as any} />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-yellow-400">Fats</span>
                      <span className="font-bold">{calories.fat}g</span>
                    </div>
                    <Progress value={(calories.fat / (calories.protein + calories.carbs + calories.fat)) * 100} className="h-2 bg-secondary" style={{ "--progress-background": "45 93% 47%" } as any} />
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Plan */}
      {plan && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-display font-bold uppercase tracking-tight">The Split</h2>
            <div className="text-sm font-medium text-muted-foreground bg-secondary px-3 py-1 rounded-md">
              {plan.weeklyVolume.workoutDays} Days / {plan.weeklyVolume.totalSets} Sets Total
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plan.weeklySchedule.map((day, idx) => (
              <Card key={idx} className={`border-border ${day.type === 'rest' ? 'bg-background opacity-70' : 'bg-card shadow-lg hover:border-primary/50 transition-colors'}`}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between text-lg">
                    <span className="font-display uppercase tracking-wider">{day.day}</span>
                    {day.type === 'workout' ? (
                      <span className="text-xs px-2 py-1 rounded bg-primary/20 text-primary font-bold">{day.focus}</span>
                    ) : (
                      <span className="text-xs px-2 py-1 rounded bg-muted text-muted-foreground font-bold">REST</span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {day.type === 'workout' ? (
                    <div className="space-y-3">
                      {day.exercises.map((ex, eIdx) => (
                        <div key={eIdx} className="bg-secondary/50 rounded-lg p-3 border border-border/50">
                          <div className="font-bold text-sm mb-1">{ex.name}</div>
                          <div className="flex justify-between text-xs text-muted-foreground mb-2">
                            <span>{ex.sets} sets × {ex.reps}</span>
                            <span>Rest: {ex.rest}</span>
                          </div>
                          <div className="text-xs border-t border-border/50 pt-2 text-muted-foreground/80">
                            {ex.instructions}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                      <Activity className="w-8 h-8 mb-2 opacity-50" />
                      <span className="text-sm font-medium">Recovery Day</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Pro Tips */}
      {plan && (
        <Card className="bg-secondary/30 border-primary/20">
          <CardHeader>
            <CardTitle className="text-lg font-display uppercase tracking-wider flex items-center gap-2 text-primary">
              <Info className="w-5 h-5" /> Coach's Notes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid md:grid-cols-2 gap-4">
              {plan.tips.map((tip, idx) => (
                <li key={idx} className="flex gap-3">
                  <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                  <span className="text-sm text-foreground/90 leading-relaxed">{tip}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
