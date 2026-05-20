import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Activity, Flame, Calculator as CalcIcon } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCalculateBmi, useCalculateCalories } from "@workspace/api-client-react";

const bmiSchema = z.object({
  weightKg: z.coerce.number().min(30).max(300),
  heightCm: z.coerce.number().min(100).max(250),
});

const calSchema = z.object({
  weightKg: z.coerce.number().min(30).max(300),
  heightCm: z.coerce.number().min(100).max(250),
  age: z.coerce.number().min(13).max(100),
  gender: z.enum(["male", "female"]),
  activityLevel: z.enum(["sedentary", "lightly_active", "moderately_active", "very_active", "extremely_active"]),
  goal: z.enum(["muscle_gain", "fat_loss", "strength", "general_fitness"]),
});

export default function Calculator() {
  const bmiMutation = useCalculateBmi();
  const calMutation = useCalculateCalories();

  const bmiForm = useForm<z.infer<typeof bmiSchema>>({
    resolver: zodResolver(bmiSchema),
    defaultValues: { weightKg: 75, heightCm: 175 },
  });

  const calForm = useForm<z.infer<typeof calSchema>>({
    resolver: zodResolver(calSchema),
    defaultValues: {
      weightKg: 75,
      heightCm: 175,
      age: 25,
      gender: "male",
      activityLevel: "moderately_active",
      goal: "muscle_gain",
    },
  });

  function onBmiSubmit(values: z.infer<typeof bmiSchema>) {
    bmiMutation.mutate({ data: values });
  }

  function onCalSubmit(values: z.infer<typeof calSchema>) {
    calMutation.mutate({ data: values });
  }

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8 pb-20">
      <header>
        <h1 className="text-4xl md:text-5xl font-display font-black uppercase tracking-tight flex items-center gap-3">
          <CalcIcon className="w-10 h-10 text-primary" /> Tools
        </h1>
        <p className="text-muted-foreground mt-2">Quick calculations without committing to a full plan.</p>
      </header>

      <div className="grid md:grid-cols-2 gap-8">
        {/* BMI Tool */}
        <div className="space-y-6">
          <Card className="bg-card border-border h-full">
            <CardHeader>
              <CardTitle className="font-display text-2xl flex items-center gap-2">
                <Activity className="text-primary w-6 h-6" /> BMI Calculator
              </CardTitle>
              <CardDescription>Determine your body mass index category.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...bmiForm}>
                <form onSubmit={bmiForm.handleSubmit(onBmiSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={bmiForm.control}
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
                      control={bmiForm.control}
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
                  </div>
                  <Button type="submit" className="w-full" disabled={bmiMutation.isPending}>
                    {bmiMutation.isPending ? "CALCULATING..." : "CALCULATE BMI"}
                  </Button>
                </form>
              </Form>

              {bmiMutation.data && (
                <div className="mt-8 p-6 bg-secondary/50 rounded-lg border border-border text-center">
                  <div className="text-5xl font-display font-black text-foreground mb-2">{bmiMutation.data.bmi}</div>
                  <div className="inline-block px-3 py-1 bg-primary/20 text-primary font-bold text-sm rounded-full mb-4 uppercase tracking-wider">
                    {bmiMutation.data.category}
                  </div>
                  <p className="text-sm text-muted-foreground">{bmiMutation.data.advice}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Macros Tool */}
        <div className="space-y-6">
          <Card className="bg-card border-border h-full">
            <CardHeader>
              <CardTitle className="font-display text-2xl flex items-center gap-2">
                <Flame className="text-orange-500 w-6 h-6" /> TDEE & Macros
              </CardTitle>
              <CardDescription>Find your daily caloric burn and macro split.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...calForm}>
                <form onSubmit={calForm.handleSubmit(onCalSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={calForm.control}
                      name="weightKg"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Weight (kg)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={calForm.control}
                      name="heightCm"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Height (cm)</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={calForm.control}
                      name="age"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Age</FormLabel>
                          <FormControl><Input type="number" {...field} /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={calForm.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Gender</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="male">Male</SelectItem>
                              <SelectItem value="female">Female</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={calForm.control}
                      name="activityLevel"
                      render={({ field }) => (
                        <FormItem className="col-span-2">
                          <FormLabel>Activity Level</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="sedentary">Sedentary</SelectItem>
                              <SelectItem value="lightly_active">Lightly Active</SelectItem>
                              <SelectItem value="moderately_active">Moderately Active</SelectItem>
                              <SelectItem value="very_active">Very Active</SelectItem>
                              <SelectItem value="extremely_active">Extremely Active</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={calForm.control}
                      name="goal"
                      render={({ field }) => (
                        <FormItem className="col-span-2">
                          <FormLabel>Goal</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="muscle_gain">Muscle Gain</SelectItem>
                              <SelectItem value="fat_loss">Fat Loss</SelectItem>
                              <SelectItem value="strength">Strength</SelectItem>
                              <SelectItem value="general_fitness">Maintenance</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                  </div>
                  <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700 text-white" disabled={calMutation.isPending}>
                    {calMutation.isPending ? "CALCULATING..." : "GET MACROS"}
                  </Button>
                </form>
              </Form>

              {calMutation.data && (
                <div className="mt-8 p-6 bg-secondary/50 rounded-lg border border-border">
                  <div className="text-center mb-6">
                    <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-1">Target Calories</div>
                    <div className="text-5xl font-display font-black text-orange-500">{calMutation.data.targetCalories}</div>
                    <div className="text-xs text-muted-foreground mt-2">BMR: {calMutation.data.bmr} | TDEE: {calMutation.data.tdee}</div>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-center border-t border-border pt-4">
                    <div>
                      <div className="text-xs text-muted-foreground uppercase">Protein</div>
                      <div className="text-xl font-bold text-blue-400">{calMutation.data.protein}g</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground uppercase">Carbs</div>
                      <div className="text-xl font-bold text-green-400">{calMutation.data.carbs}g</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground uppercase">Fat</div>
                      <div className="text-xl font-bold text-yellow-400">{calMutation.data.fat}g</div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
