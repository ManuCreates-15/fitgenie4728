import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, workoutSessionsTable } from "@workspace/db";
import { GetWorkoutStreakQueryParams } from "@workspace/api-zod";
import { startOfWeek, format, subWeeks, parseISO, isWithinInterval, endOfWeek } from "date-fns";

const router = Router();

function getWeekKey(date: Date): string {
  return format(startOfWeek(date, { weekStartsOn: 1 }), "yyyy-MM-dd");
}

const MESSAGES: Record<number, string> = {
  0: "Start your journey. Log your first workout today.",
  1: "One week down. Show up again this week.",
  2: "Two weeks strong. You are building a habit.",
  3: "Three weeks in. Consistency is becoming your superpower.",
  4: "A full month of training. Most people quit by now — you did not.",
  5: "Five weeks. Your body is changing whether you see it yet or not.",
  6: "Six week streak. You are in the top 10% for gym consistency.",
  7: "Seven weeks. Discipline is now stronger than motivation.",
  8: "Eight weeks. Real, lasting results are building every session.",
};

function getMessage(streak: number): string {
  if (streak >= 12) return `${streak} weeks straight. You are elite. Do not stop now.`;
  if (streak >= 9) return `${streak} week streak. You are on another level. Keep the standard.`;
  return MESSAGES[streak] ?? `${streak} week streak. Keep going.`;
}

router.get("/workout/streak", async (req, res) => {
  const parsed = GetWorkoutStreakQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "userSessionId is required" });
    return;
  }

  const { userSessionId } = parsed.data;

  const sessions = await db
    .select({ date: workoutSessionsTable.date })
    .from(workoutSessionsTable)
    .where(eq(workoutSessionsTable.userSessionId, userSessionId))
    .orderBy(workoutSessionsTable.date);

  const totalWorkouts = sessions.length;
  const lastWorkoutDate = sessions.length > 0 ? sessions[sessions.length - 1].date : null;

  if (sessions.length === 0) {
    res.json({
      currentStreak: 0,
      longestStreak: 0,
      totalWorkouts: 0,
      lastWorkoutDate: null,
      motivationalMessage: getMessage(0),
      weeklyHistory: buildWeeklyHistory(new Set(), 12),
    });
    return;
  }

  // Build a set of week keys that had at least one workout
  const activeWeeks = new Set<string>();
  for (const session of sessions) {
    activeWeeks.add(getWeekKey(parseISO(session.date)));
  }

  // Calculate current streak (consecutive weeks ending at current or last week)
  const now = new Date();
  const thisWeek = getWeekKey(now);
  const lastWeek = getWeekKey(subWeeks(now, 1));

  // Start from current week or last week (grace period — if you haven't worked out yet this week, don't break streak)
  let streakWeekStart = activeWeeks.has(thisWeek) ? thisWeek : lastWeek;
  let currentStreak = 0;

  if (activeWeeks.has(streakWeekStart)) {
    currentStreak = 1;
    let checkWeek = startOfWeek(parseISO(streakWeekStart), { weekStartsOn: 1 });
    while (true) {
      const prevWeek = getWeekKey(subWeeks(checkWeek, 1));
      if (activeWeeks.has(prevWeek)) {
        currentStreak++;
        checkWeek = subWeeks(checkWeek, 1);
      } else {
        break;
      }
    }
  }

  // Calculate longest streak
  const sortedWeeks = Array.from(activeWeeks).sort();
  let longestStreak = 0;
  let runningStreak = 0;
  let prevWeekDate: Date | null = null;

  for (const weekKey of sortedWeeks) {
    const weekDate = parseISO(weekKey);
    if (prevWeekDate) {
      const expectedPrev = getWeekKey(subWeeks(weekDate, 1));
      if (getWeekKey(prevWeekDate) === expectedPrev) {
        runningStreak++;
      } else {
        runningStreak = 1;
      }
    } else {
      runningStreak = 1;
    }
    longestStreak = Math.max(longestStreak, runningStreak);
    prevWeekDate = weekDate;
  }

  req.log.info({ userSessionId, currentStreak, longestStreak }, "Fetched workout streak");
  res.json({
    currentStreak,
    longestStreak,
    totalWorkouts,
    lastWorkoutDate,
    motivationalMessage: getMessage(currentStreak),
    weeklyHistory: buildWeeklyHistory(activeWeeks, 12),
  });
});

function buildWeeklyHistory(activeWeeks: Set<string>, count: number) {
  const now = new Date();
  const history = [];
  for (let i = count - 1; i >= 0; i--) {
    const weekStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
    const key = getWeekKey(weekStart);
    history.push({
      weekLabel: format(weekStart, "MMM d"),
      hasWorkout: activeWeeks.has(key),
    });
  }
  return history;
}

export default router;
