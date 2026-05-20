import { useState } from "react";
import { format } from "date-fns";
import { 
  LineChart as RechartsLineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from "recharts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Plus, Dumbbell, TrendingUp, Calendar, Trash2 } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { getSessionId } from "@/lib/session";
import { 
  useGetProgressEntries, 
  useGetProgressSummary, 
  useLogProgress, 
  useDeleteProgressEntry,
  getGetProgressEntriesQueryKey,
  getGetProgressSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const progressSchema = z.object({
  weightKg: z.coerce.number().min(30).max(300),
  workoutCompleted: z.boolean().default(false),
  benchPressKg: z.coerce.number().optional().or(z.literal('')),
  squatKg: z.coerce.number().optional().or(z.literal('')),
  deadliftKg: z.coerce.number().optional().or(z.literal('')),
  workoutNotes: z.string().optional(),
});

export default function Progress() {
  const [isLogOpen, setIsLogOpen] = useState(false);
  const sessionId = getSessionId();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const entriesQuery = useGetProgressEntries(
    { sessionId }, 
    { query: { enabled: !!sessionId, queryKey: getGetProgressEntriesQueryKey({ sessionId }) } }
  );

  const summaryQuery = useGetProgressSummary(
    { sessionId },
    { query: { enabled: !!sessionId, queryKey: getGetProgressSummaryQueryKey({ sessionId }) } }
  );

  const logMutation = useLogProgress();
  const deleteMutation = useDeleteProgressEntry();

  const form = useForm<z.infer<typeof progressSchema>>({
    resolver: zodResolver(progressSchema),
    defaultValues: {
      weightKg: 75,
      workoutCompleted: true,
      benchPressKg: undefined,
      squatKg: undefined,
      deadliftKg: undefined,
      workoutNotes: "",
    },
  });

  function onSubmit(values: z.infer<typeof progressSchema>) {
    const today = new Date().toISOString().split('T')[0];
    
    const payload = {
      sessionId,
      date: today,
      weightKg: values.weightKg,
      workoutCompleted: values.workoutCompleted,
      workoutNotes: values.workoutNotes || null,
      benchPressKg: values.benchPressKg ? Number(values.benchPressKg) : null,
      squatKg: values.squatKg ? Number(values.squatKg) : null,
      deadliftKg: values.deadliftKg ? Number(values.deadliftKg) : null,
    };

    logMutation.mutate({ data: payload }, {
      onSuccess: () => {
        toast({ title: "Progress logged successfully!" });
        setIsLogOpen(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getGetProgressEntriesQueryKey({ sessionId }) });
        queryClient.invalidateQueries({ queryKey: getGetProgressSummaryQueryKey({ sessionId }) });
      },
      onError: () => {
        toast({ title: "Failed to log progress", variant: "destructive" });
      }
    });
  }

  function handleDelete(id: number) {
    if (confirm("Delete this entry?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProgressEntriesQueryKey({ sessionId }) });
          queryClient.invalidateQueries({ queryKey: getGetProgressSummaryQueryKey({ sessionId }) });
        }
      });
    }
  }

  const isLoading = entriesQuery.isLoading || summaryQuery.isLoading;

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8 pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl font-display font-black uppercase tracking-tight">Progress</h1>
          <p className="text-muted-foreground mt-1">Track your evolution day by day.</p>
        </div>
        <Dialog open={isLogOpen} onOpenChange={setIsLogOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-[0_0_15px_rgba(255,69,0,0.4)] px-6">
              <Plus className="w-5 h-5 mr-2" /> LOG TODAY
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] bg-card border-border">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl">Log Daily Progress</DialogTitle>
              <DialogDescription>Record your stats for today. Consistency is key.</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="weightKg"
                    render={({ field }) => (
                      <FormItem className="col-span-2 sm:col-span-1">
                        <FormLabel>Body Weight (kg)*</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="workoutCompleted"
                    render={({ field }) => (
                      <FormItem className="col-span-2 sm:col-span-1 flex flex-row items-end space-x-3 space-y-0 rounded-md border border-border p-3">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Workout Done</FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>

                <div className="pt-2 border-t border-border mt-4">
                  <h4 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Strength PRs (Optional)</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <FormField
                      control={form.control}
                      name="benchPressKg"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Bench</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="kg" {...field} value={field.value ?? ''} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="squatKg"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Squat</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="kg" {...field} value={field.value ?? ''} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="deadliftKg"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs">Deadlift</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="kg" {...field} value={field.value ?? ''} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="workoutNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea placeholder="How did you feel today?" className="resize-none" {...field} value={field.value ?? ''} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full mt-6" disabled={logMutation.isPending}>
                  {logMutation.isPending ? "SAVING..." : "SAVE ENTRY"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-4 gap-6">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="md:col-span-4 h-96 rounded-xl" />
        </div>
      ) : (
        <>
          {/* Summary Stats */}
          {summaryQuery.data && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Total Logs</div>
                  <div className="text-3xl font-display font-black text-primary">{summaryQuery.data.totalEntries}</div>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Workouts</div>
                  <div className="text-3xl font-display font-black text-primary">{summaryQuery.data.workoutsCompleted}</div>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Current Weight</div>
                  <div className="text-3xl font-display font-black">{summaryQuery.data.currentWeight ? `${summaryQuery.data.currentWeight}kg` : '--'}</div>
                </CardContent>
              </Card>
              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-2">Change</div>
                  <div className={`text-3xl font-display font-black ${
                    (summaryQuery.data.weightChange ?? 0) > 0 ? 'text-destructive' : 'text-green-500'
                  }`}>
                    {summaryQuery.data.weightChange ? `${summaryQuery.data.weightChange > 0 ? '+' : ''}${summaryQuery.data.weightChange}kg` : '--'}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Charts */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2 uppercase tracking-wide">
                  <TrendingUp className="w-5 h-5 text-primary" /> Weight Trajectory
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                {summaryQuery.data?.weightHistory && summaryQuery.data.weightHistory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsLineChart data={summaryQuery.data.weightHistory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                      <XAxis dataKey="date" stroke="#888" tickFormatter={(val) => format(new Date(val), 'MMM d')} />
                      <YAxis stroke="#888" domain={['dataMin - 2', 'dataMax + 2']} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '8px' }}
                        labelFormatter={(val) => format(new Date(val), 'MMM d, yyyy')}
                      />
                      <Line type="monotone" dataKey="weight" stroke="#ff4500" strokeWidth={3} dot={{ r: 4, fill: '#ff4500' }} activeDot={{ r: 6 }} />
                    </RechartsLineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">Not enough data to display chart</div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="font-display flex items-center gap-2 uppercase tracking-wide">
                  <Dumbbell className="w-5 h-5 text-primary" /> Strength PRs
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                {summaryQuery.data?.strengthHistory && summaryQuery.data.strengthHistory.filter(h => h.benchPressKg || h.squatKg || h.deadliftKg).length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsLineChart data={summaryQuery.data.strengthHistory.filter(h => h.benchPressKg || h.squatKg || h.deadliftKg)}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                      <XAxis dataKey="date" stroke="#888" tickFormatter={(val) => format(new Date(val), 'MMM d')} />
                      <YAxis stroke="#888" />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '8px' }}
                        labelFormatter={(val) => format(new Date(val), 'MMM d, yyyy')}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="benchPressKg" name="Bench" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                      <Line type="monotone" dataKey="squatKg" name="Squat" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                      <Line type="monotone" dataKey="deadliftKg" name="Deadlift" stroke="#eab308" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                    </RechartsLineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">Log strength stats to see chart</div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* History Log */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="font-display uppercase tracking-wide">History Log</CardTitle>
            </CardHeader>
            <CardContent>
              {entriesQuery.data && entriesQuery.data.length > 0 ? (
                <div className="space-y-4">
                  {entriesQuery.data.map((entry) => (
                    <div key={entry.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border/50">
                      <div className="flex items-center gap-4 mb-3 sm:mb-0">
                        <div className="w-12 h-12 rounded-lg bg-background flex flex-col items-center justify-center border border-border">
                          <span className="text-xs font-medium text-muted-foreground uppercase">{format(new Date(entry.date), 'MMM')}</span>
                          <span className="text-lg font-bold leading-none">{format(new Date(entry.date), 'd')}</span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-lg">{entry.weightKg}kg</span>
                            {entry.workoutCompleted && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary/20 text-primary uppercase">Workout Done</span>
                            )}
                          </div>
                          {(entry.benchPressKg || entry.squatKg || entry.deadliftKg) && (
                            <div className="text-xs text-muted-foreground mt-1 flex gap-3">
                              {entry.benchPressKg && <span>B: {entry.benchPressKg}</span>}
                              {entry.squatKg && <span>S: {entry.squatKg}</span>}
                              {entry.deadliftKg && <span>D: {entry.deadliftKg}</span>}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4">
                        {entry.workoutNotes && (
                          <div className="text-sm text-muted-foreground max-w-[200px] truncate italic">
                            "{entry.workoutNotes}"
                          </div>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(entry.id)} className="text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-muted-foreground">
                  <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No entries yet. Start logging your progress today.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
