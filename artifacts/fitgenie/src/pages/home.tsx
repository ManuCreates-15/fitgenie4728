import { useState } from "react";
import { useLocation } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Dumbbell, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { saveWorkoutInput } from "@/lib/session";

const formSchema = z.object({
  goal: z.enum(["muscle_gain", "fat_loss", "strength", "general_fitness"]),
  weightKg: z.coerce.number().min(30).max(300),
  heightCm: z.coerce.number().min(100).max(250),
  age: z.coerce.number().min(13).max(100),
  gender: z.enum(["male", "female"]),
  experienceLevel: z.enum(["beginner", "intermediate", "advanced"]),
  workoutDaysPerWeek: z.coerce.number().min(2).max(7),
});

export default function Home() {
  const [, setLocation] = useLocation();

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

  function onSubmit(values: z.infer<typeof formSchema>) {
    saveWorkoutInput(values);
    setLocation("/plan");
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-primary text-sm font-semibold tracking-wide uppercase">
              <Dumbbell className="w-4 h-4" />
              FitGenie AI
            </div>
            <h1 className="text-5xl md:text-7xl font-display font-black leading-[1.1] text-foreground">
              BUILD YOUR <span className="text-primary">ULTIMATE</span> PHYSIQUE.
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-md">
              No generic templates. Get a hyper-personalized, science-backed workout plan built specifically for your goals, body, and schedule.
            </p>
          </div>

          <Card className="border-border bg-card shadow-2xl">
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

                  <Button type="submit" className="w-full h-12 text-lg font-bold mt-4 shadow-[0_0_20px_rgba(255,69,0,0.4)]">
                    GENERATE PLAN <ArrowRight className="ml-2 w-5 h-5" />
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
