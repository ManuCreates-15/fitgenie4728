import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Utensils, Flame, Info, ShoppingCart, ListChecks } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useGenerateIndianDietPlan } from "@workspace/api-client-react";
import { getAccessToken } from "@/lib/supabase-auth";

const dietSchema = z.object({
  weightKg: z.coerce.number().min(30).max(300),
  goal: z.enum(["muscle_gain", "fat_loss", "maintenance"]),
  budget: z.enum(["low", "medium", "high"]),
  dietType: z.enum(["vegetarian", "eggetarian", "non_vegetarian"]),
});

export default function Diet() {
  const mutation = useGenerateIndianDietPlan();

  const form = useForm<z.infer<typeof dietSchema>>({
    resolver: zodResolver(dietSchema),
    defaultValues: {
      weightKg: 75,
      goal: "muscle_gain",
      budget: "medium",
      dietType: "vegetarian",
    },
  });

  function onSubmit(values: z.infer<typeof dietSchema>) {
    mutation.mutate({ data: values });
  }

  const dietPlan = mutation.data;
  const lastSavedDietPlan = useRef<unknown>(null);
  useEffect(() => {
    if (!mutation.data || lastSavedDietPlan.current === mutation.data) return;
    lastSavedDietPlan.current = mutation.data;
    void (async () => {
      const token = await getAccessToken();
      if (!token) return;
      const response = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ planType: "diet", input: form.getValues(), result: mutation.data }),
      });
      if (!response.ok) lastSavedDietPlan.current = null;
    })().catch(() => { lastSavedDietPlan.current = null; });
  }, [mutation.data]);

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8 pb-20">
      <header>
        <h1 className="text-4xl md:text-5xl font-display font-black uppercase tracking-tight flex items-center gap-3">
          <Utensils className="w-10 h-10 text-primary" /> Diet Planner
        </h1>
        <p className="text-muted-foreground mt-2">Generate a personalized Indian diet plan based on your preferences.</p>
      </header>

      <div className="grid md:grid-cols-[350px_1fr] gap-8 items-start">
        {/* Input Form */}
        <Card className="bg-card border-border sticky top-6">
          <CardHeader>
            <CardTitle className="font-display text-2xl flex items-center gap-2">
              <Utensils className="text-primary w-6 h-6" /> Your Profile
            </CardTitle>
            <CardDescription>Enter details to get started.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="weightKg"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Weight (kg)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} data-testid="input-weight" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="goal"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Goal</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-goal"><SelectValue /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="muscle_gain">Build Muscle</SelectItem>
                          <SelectItem value="fat_loss">Lose Fat</SelectItem>
                          <SelectItem value="maintenance">Maintenance</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="dietType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Diet Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-diet-type"><SelectValue /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="vegetarian">Vegetarian</SelectItem>
                          <SelectItem value="eggetarian">Eggetarian</SelectItem>
                          <SelectItem value="non_vegetarian">Non-Vegetarian</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="budget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Budget</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-budget"><SelectValue /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="low">Budget-Friendly (&lt; Rs 200/day)</SelectItem>
                          <SelectItem value="medium">Moderate (Rs 200-400/day)</SelectItem>
                          <SelectItem value="high">High (Rs 400+/day)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold" 
                  disabled={mutation.isPending}
                  data-testid="button-generate"
                >
                  {mutation.isPending ? "GENERATING..." : "GENERATE DIET PLAN"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="space-y-8">
          {!dietPlan && !mutation.isPending && (
            <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center border-2 border-dashed border-border rounded-xl bg-card/50 p-8">
              <Utensils className="w-16 h-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-xl font-display font-bold text-muted-foreground mb-2">No Plan Yet</h3>
              <p className="text-muted-foreground max-w-sm">Fill out your profile and click generate to get your personalized Indian diet plan.</p>
            </div>
          )}

          {mutation.isPending && (
            <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center space-y-4">
              <div className="w-16 h-16 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
              <p className="text-lg font-display text-muted-foreground animate-pulse">Crafting your personalized plan...</p>
            </div>
          )}

          {dietPlan && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Daily Macro Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="bg-card border-border">
                  <CardContent className="p-6 text-center">
                    <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Calories</div>
                    <div className="text-3xl font-display font-black text-orange-500" data-testid="text-total-calories">{dietPlan.dailyTotals.calories}</div>
                  </CardContent>
                </Card>
                <Card className="bg-card border-border">
                  <CardContent className="p-6 text-center">
                    <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Protein</div>
                    <div className="text-3xl font-display font-black text-blue-400" data-testid="text-total-protein">{dietPlan.dailyTotals.protein}g</div>
                  </CardContent>
                </Card>
                <Card className="bg-card border-border">
                  <CardContent className="p-6 text-center">
                    <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Carbs</div>
                    <div className="text-3xl font-display font-black text-green-400" data-testid="text-total-carbs">{dietPlan.dailyTotals.carbs}g</div>
                  </CardContent>
                </Card>
                <Card className="bg-card border-border">
                  <CardContent className="p-6 text-center">
                    <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Fat</div>
                    <div className="text-3xl font-display font-black text-yellow-400" data-testid="text-total-fat">{dietPlan.dailyTotals.fat}g</div>
                  </CardContent>
                </Card>
              </div>

              {/* Meal Cards */}
              <div className="space-y-6">
                <h2 className="text-2xl font-display font-bold flex items-center gap-2">
                  <Flame className="w-6 h-6 text-primary" /> Daily Meals
                </h2>
                <div className="grid gap-6">
                  {dietPlan.meals.map((meal, index) => (
                    <Card key={index} className="bg-card border-border overflow-hidden" data-testid={`card-meal-${index}`}>
                      <div className="bg-secondary/40 px-6 py-4 border-b border-border flex justify-between items-center">
                        <h3 className="font-display font-bold text-xl">{meal.name}</h3>
                        <Badge variant="outline" className="bg-background text-muted-foreground">
                          {meal.time}
                        </Badge>
                      </div>
                      <CardContent className="p-0">
                        <ul className="divide-y divide-border">
                          {meal.items.map((item, itemIdx) => (
                            <li key={itemIdx} className="px-6 py-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 hover:bg-secondary/20 transition-colors">
                              <div>
                                <div className="font-medium text-foreground">{item.name}</div>
                                <div className="text-sm text-muted-foreground">{item.quantity}</div>
                              </div>
                              <div className="flex items-center gap-4 text-sm whitespace-nowrap">
                                <span className="text-muted-foreground"><span className="text-foreground font-medium">{item.calories}</span> kcal</span>
                                <span className="text-blue-400/80"><span className="text-blue-400 font-medium">{item.protein}g</span> P</span>
                                <span className="text-green-400/80"><span className="text-green-400 font-medium">{item.carbs}g</span> C</span>
                                <span className="text-yellow-400/80"><span className="text-yellow-400 font-medium">{item.fat}g</span> F</span>
                              </div>
                            </li>
                          ))}
                        </ul>
                        <div className="bg-primary/5 px-6 py-4 border-t border-border flex justify-between items-center text-sm">
                          <span className="font-bold text-primary uppercase tracking-wider text-xs">Meal Totals</span>
                          <div className="flex gap-4 font-medium">
                            <span>{meal.totalCalories} kcal</span>
                            <span className="text-blue-400">{meal.totalProtein}g P</span>
                            <span className="text-green-400">{meal.totalCarbs}g C</span>
                            <span className="text-yellow-400">{meal.totalFat}g F</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              {/* Tips & Shopping List */}
              <div className="grid md:grid-cols-2 gap-6">
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="font-display text-xl flex items-center gap-2">
                      <Info className="w-5 h-5 text-blue-400" /> Pro Tips
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ol className="space-y-3 list-decimal list-inside text-muted-foreground text-sm pl-4 marker:text-primary marker:font-bold">
                      {dietPlan.tips.map((tip, idx) => (
                        <li key={idx} className="pl-2">{tip}</li>
                      ))}
                    </ol>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle className="font-display text-xl flex items-center gap-2">
                      <ShoppingCart className="w-5 h-5 text-green-400" /> Shopping List
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {dietPlan.shoppingList.map((item, idx) => (
                        <Badge key={idx} variant="secondary" className="bg-secondary text-secondary-foreground">
                          {item}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
