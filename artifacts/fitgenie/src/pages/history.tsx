import { useState } from "react";
import { format } from "date-fns";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { Plus, Trash2, ChevronDown, Calendar, History as HistoryIcon, Dumbbell, X, Trophy } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { getSessionId } from "@/lib/session";
import { 
  useGetWorkoutSessions, 
  useLogWorkoutSession, 
  useDeleteWorkoutSession,
  useGetVolumeHistory,
  useGetPersonalRecords,
  getGetWorkoutSessionsQueryKey,
  getGetVolumeHistoryQueryKey,
  getGetPersonalRecordsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const setSchema = z.object({
  reps: z.coerce.number().min(1, "Reps > 0"),
  weightKg: z.coerce.number().min(0, "Weight >= 0"),
});

const exerciseSchema = z.object({
  exerciseName: z.string().min(1, "Required"),
  muscleGroup: z.string().min(1, "Required"),
  sets: z.array(setSchema).min(1, "At least 1 set"),
});

const historySchema = z.object({
  date: z.string().min(1, "Date is required"),
  workoutName: z.string().min(1, "Required"),
  notes: z.string().optional(),
  exercises: z.array(exerciseSchema).min(1, "At least 1 exercise required"),
});

type HistoryFormValues = z.infer<typeof historySchema>;

export default function HistoryPage() {
  const sessionId = getSessionId();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const sessionsQuery = useGetWorkoutSessions(
    { userSessionId: sessionId }, 
    { query: { enabled: !!sessionId, queryKey: getGetWorkoutSessionsQueryKey({ userSessionId: sessionId }) } }
  );

  const volumeQuery = useGetVolumeHistory(
    { userSessionId: sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetVolumeHistoryQueryKey({ userSessionId: sessionId }) } }
  );

  const prQuery = useGetPersonalRecords(
    { userSessionId: sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetPersonalRecordsQueryKey({ userSessionId: sessionId }) } }
  );

  const logMutation = useLogWorkoutSession();
  const deleteMutation = useDeleteWorkoutSession();

  const form = useForm<HistoryFormValues>({
    resolver: zodResolver(historySchema),
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      workoutName: "",
      notes: "",
      exercises: [
        {
          exerciseName: "",
          muscleGroup: "",
          sets: [{ reps: 0, weightKg: 0 }],
        }
      ],
    },
  });

  const { fields: exerciseFields, append: appendExercise, remove: removeExercise } = useFieldArray({
    control: form.control,
    name: "exercises",
  });

  function onSubmit(values: HistoryFormValues) {
    const payload = {
      userSessionId: sessionId,
      ...values,
      notes: values.notes || undefined,
    };

    logMutation.mutate({ data: payload as any }, {
      onSuccess: () => {
        toast({ title: "Workout session logged successfully!" });
        form.reset({
          date: new Date().toISOString().split('T')[0],
          workoutName: "",
          notes: "",
          exercises: [
            {
              exerciseName: "",
              muscleGroup: "",
              sets: [{ reps: 0, weightKg: 0 }],
            }
          ],
        });
        queryClient.invalidateQueries({ queryKey: getGetWorkoutSessionsQueryKey({ userSessionId: sessionId }) });
        queryClient.invalidateQueries({ queryKey: getGetVolumeHistoryQueryKey({ userSessionId: sessionId }) });
        queryClient.invalidateQueries({ queryKey: getGetPersonalRecordsQueryKey({ userSessionId: sessionId }) });
      },
      onError: () => {
        toast({ title: "Failed to log workout", variant: "destructive" });
      }
    });
  }

  function handleDelete(id: number) {
    if (confirm("Delete this session? This action cannot be undone.")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetWorkoutSessionsQueryKey({ userSessionId: sessionId }) });
          queryClient.invalidateQueries({ queryKey: getGetVolumeHistoryQueryKey({ userSessionId: sessionId }) });
          toast({ title: "Session deleted." });
        },
        onError: () => {
          toast({ title: "Failed to delete session", variant: "destructive" });
        }
      });
    }
  }

  const isLoading = sessionsQuery.isLoading || volumeQuery.isLoading;

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 pb-20">
      <div>
        <h1 className="text-4xl md:text-5xl font-display font-black uppercase tracking-tight">History</h1>
        <p className="text-muted-foreground mt-1">Log your sessions and track your volume.</p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="bg-card border-border sticky top-6">
            <CardHeader>
              <CardTitle className="font-display text-2xl">Log New Session</CardTitle>
              <CardDescription>Record your sets, reps, and weights.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="workoutName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Workout Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Push Day" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Notes (Optional)</FormLabel>
                        <FormControl>
                            <Textarea placeholder="How did it feel?" className="resize-none" {...field} value={field.value ?? ''} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                  />

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Exercises</h3>
                    </div>
                    
                    {exerciseFields.map((exerciseField, index) => (
                      <Card key={exerciseField.id} className="p-4 bg-background border-border relative">
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="icon" 
                          className="absolute right-2 top-2 h-6 w-6 text-muted-foreground hover:text-destructive"
                          onClick={() => removeExercise(index)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                        
                        <div className="grid gap-4 mb-4 pt-2">
                          <FormField
                            control={form.control}
                            name={`exercises.${index}.exerciseName`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">Exercise Name</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g. Bench Press" className="h-8 text-sm" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`exercises.${index}.muscleGroup`}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">Muscle Group</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger className="h-8 text-sm">
                                      <SelectValue placeholder="Select" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio', 'Other'].map(m => (
                                      <SelectItem key={m} value={m}>{m}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <ExerciseSetsField control={form.control} exerciseIndex={index} />
                        
                      </Card>
                    ))}

                    <Button 
                      type="button" 
                      variant="outline" 
                      className="w-full border-dashed"
                      onClick={() => appendExercise({ exerciseName: "", muscleGroup: "", sets: [{ reps: 0, weightKg: 0 }] })}
                    >
                      <Plus className="w-4 h-4 mr-2" /> Add Exercise
                    </Button>
                  </div>

                  <Button type="submit" className="w-full font-bold tracking-wide shadow-[0_0_15px_rgba(255,69,0,0.4)]" disabled={logMutation.isPending}>
                    {logMutation.isPending ? "LOGGING..." : "LOG SESSION"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: History & Charts */}
        <div className="lg:col-span-7 space-y-6">
          {isLoading ? (
            <div className="space-y-6">
              <Skeleton className="h-[200px] w-full rounded-xl" />
              <Skeleton className="h-[300px] w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : (
            <>
              {/* Personal Records */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pt-1 pb-2">
                  <Trophy className="w-6 h-6 text-primary" />
                  <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-foreground">
                    Personal Records
                  </h3>
                </div>
                
                {prQuery.isLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Skeleton className="h-24 w-full rounded-xl" />
                    <Skeleton className="h-24 w-full rounded-xl" />
                  </div>
                ) : prQuery.data && prQuery.data.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {prQuery.data.map((pr, i) => (
                      <Card key={i} className="bg-card/60 border-border/60 hover:border-primary/50 hover:shadow-[0_0_15px_rgba(255,69,0,0.15)] transition-all overflow-hidden group">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-display font-bold text-lg group-hover:text-primary transition-colors line-clamp-1" title={pr.exerciseName}>
                              {pr.exerciseName}
                            </h4>
                            <Badge className="bg-primary/10 text-primary hover:bg-primary/20 border-none shrink-0 text-[10px] px-1.5 py-0">
                              {pr.muscleGroup}
                            </Badge>
                          </div>
                          <div className="flex items-end justify-between mt-4">
                            <div>
                              <div className="font-mono text-xl font-bold leading-none mb-1">
                                {pr.bestWeightKg}<span className="text-sm font-sans text-muted-foreground font-normal">kg</span> <span className="text-muted-foreground text-sm font-sans font-normal mx-0.5">×</span> {pr.bestReps}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                est. 1RM: {pr.estimated1RM} kg
                              </div>
                            </div>
                            <div className="text-[10px] text-muted-foreground/70 uppercase tracking-wider font-medium">
                              {format(new Date(pr.achievedOn), 'MMM d, yyyy')}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="bg-card/40 border-dashed border-border/50">
                    <CardContent className="py-6 flex flex-col items-center justify-center text-center">
                      <Trophy className="w-8 h-8 mb-2 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">Log workouts to unlock your PRs.</p>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Volume Chart */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="font-display flex items-center gap-2 uppercase tracking-wide">
                    <HistoryIcon className="w-5 h-5 text-primary" /> Volume History
                  </CardTitle>
                </CardHeader>
                <CardContent className="h-[300px]">
                  {volumeQuery.data && volumeQuery.data.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={volumeQuery.data}>
                        <defs>
                          <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ff4500" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#ff4500" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                        <XAxis dataKey="date" stroke="#888" tickFormatter={(val) => format(new Date(val), 'MMM d')} />
                        <YAxis stroke="#888" />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '8px' }}
                          labelFormatter={(val) => format(new Date(val), 'MMM d, yyyy')}
                        />
                        <Area type="monotone" dataKey="totalVolume" name="Volume (kg)" stroke="#ff4500" strokeWidth={3} fillOpacity={1} fill="url(#colorVolume)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-muted-foreground">
                      Log workouts to see your volume over time.
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* History List */}
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-bold uppercase tracking-wide pt-4">Recent Sessions</h3>
                {sessionsQuery.data && sessionsQuery.data.length > 0 ? (
                  <div className="space-y-4">
                    {sessionsQuery.data.map((session) => (
                      <Card key={session.id} className="bg-card border-border overflow-hidden">
                        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="font-display font-bold text-xl">{session.workoutName}</h4>
                              <Badge variant="outline" className="text-xs bg-background">
                                {format(new Date(session.date), 'MMM d, yyyy')}
                              </Badge>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                              <Badge className="bg-secondary/50 text-secondary-foreground hover:bg-secondary/50 border-none">
                                {session.exerciseCount} Exercises
                              </Badge>
                              <Badge className="bg-secondary/50 text-secondary-foreground hover:bg-secondary/50 border-none">
                                {session.totalSets} Sets
                              </Badge>
                              <Badge className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/10">
                                {session.totalVolume} kg Vol
                              </Badge>
                            </div>
                            {session.notes && (
                              <p className="text-sm mt-3 italic text-muted-foreground border-l-2 border-primary/30 pl-3">
                                "{session.notes}"
                              </p>
                            )}
                          </div>
                          
                          <div className="flex items-center sm:flex-col justify-end gap-2 shrink-0">
                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(session.id)}>
                              <Trash2 className="w-4 h-4 mr-2" /> Delete
                            </Button>
                          </div>
                        </div>

                        {(session as any).exercises && (session as any).exercises.length > 0 && (
                          <div className="border-t border-border bg-background/50 p-4">
                            <Collapsible>
                              <CollapsibleTrigger className="flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors group w-full">
                                <ChevronDown className="w-4 h-4 mr-2 transition-transform group-data-[state=open]:rotate-180" />
                                View Workout Breakdown
                              </CollapsibleTrigger>
                              <CollapsibleContent className="pt-4 space-y-4">
                                {(session as any).exercises.map((ex: any, i: number) => (
                                  <div key={i} className="text-sm">
                                    <div className="flex items-center justify-between font-semibold mb-1">
                                      <span>{ex.exerciseName}</span>
                                      <span className="text-xs text-muted-foreground font-normal bg-secondary px-2 py-0.5 rounded">{ex.muscleGroup}</span>
                                    </div>
                                    <div className="space-y-1">
                                      {ex.sets.map((set: any, j: number) => (
                                        <div key={j} className="flex items-center justify-between text-muted-foreground pl-2 text-xs">
                                          <span>Set {j + 1}</span>
                                          <span className="font-mono bg-card px-1.5 py-0.5 rounded border border-border">
                                            <span className="text-foreground font-medium">{set.reps}</span> reps × <span className="text-foreground font-medium">{set.weightKg}</span> kg
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </CollapsibleContent>
                            </Collapsible>
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="bg-card border-dashed">
                    <CardContent className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
                      <Dumbbell className="w-12 h-12 mb-4 opacity-20" />
                      <p className="text-lg font-medium text-foreground mb-1">No sessions logged</p>
                      <p className="text-sm max-w-sm">Your workout history will appear here. Log your first session to start tracking your volume.</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Separate component for sets field array to avoid re-rendering entire form
function ExerciseSetsField({ control, exerciseIndex }: { control: any, exerciseIndex: number }) {
  const { fields: setFields, append: appendSet, remove: removeSet } = useFieldArray({
    control,
    name: `exercises.${exerciseIndex}.sets`,
  });

  return (
    <div className="space-y-2 mt-4">
      <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pl-1 mb-1">Sets</div>
      {setFields.map((setField, setIndex) => (
        <div key={setField.id} className="flex items-end gap-2">
          <div className="w-8 shrink-0 pb-2 text-xs text-muted-foreground text-center">
            {setIndex + 1}.
          </div>
          <FormField
            control={control}
            name={`exercises.${exerciseIndex}.sets.${setIndex}.reps`}
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel className="text-[10px] sr-only">Reps</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="Reps" className="h-8 text-sm" {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <div className="pb-2 text-xs text-muted-foreground">×</div>
          <FormField
            control={control}
            name={`exercises.${exerciseIndex}.sets.${setIndex}.weightKg`}
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel className="text-[10px] sr-only">Weight</FormLabel>
                <FormControl>
                  <Input type="number" step="0.5" placeholder="kg" className="h-8 text-sm" {...field} />
                </FormControl>
              </FormItem>
            )}
          />
          <Button 
            type="button" 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 text-muted-foreground shrink-0 hover:text-destructive"
            onClick={() => removeSet(setIndex)}
            disabled={setFields.length === 1}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ))}
      <Button 
        type="button" 
        variant="ghost" 
        size="sm" 
        className="w-full text-xs mt-2 bg-secondary/50 hover:bg-secondary"
        onClick={() => appendSet({ reps: 0, weightKg: 0 })}
      >
        <Plus className="w-3 h-3 mr-1" /> Add Set
      </Button>
    </div>
  );
}
