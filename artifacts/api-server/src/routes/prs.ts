import { Router } from "express";
import { eq, sql } from "drizzle-orm";
import { db, workoutSessionsTable, workoutSetsTable } from "@workspace/db";
import { GetPersonalRecordsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/workout/prs", async (req, res) => {
  const parsed = GetPersonalRecordsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "userSessionId is required" });
    return;
  }

  const { userSessionId } = parsed.data;

  // Get all sessions for this user
  const sessions = await db
    .select({ id: workoutSessionsTable.id, date: workoutSessionsTable.date })
    .from(workoutSessionsTable)
    .where(eq(workoutSessionsTable.userSessionId, userSessionId));

  if (sessions.length === 0) {
    res.json([]);
    return;
  }

  const sessionIds = sessions.map((s) => s.id);
  const sessionDateMap = new Map(sessions.map((s) => [s.id, s.date]));

  // Get all sets for this user's sessions
  const allSets = await db
    .select()
    .from(workoutSetsTable)
    .where(
      sql`${workoutSetsTable.workoutSessionId} = ANY(ARRAY[${sql.join(
        sessionIds.map((id) => sql`${id}`),
        sql`, `
      )}]::int[])`
    );

  // Group by exercise name and find best set (by estimated 1RM using Epley formula)
  const prMap = new Map<
    string,
    {
      exerciseName: string;
      muscleGroup: string;
      bestWeightKg: number;
      bestReps: number;
      estimated1RM: number;
      sessionId: number;
    }
  >();

  for (const set of allSets) {
    // Epley formula: weight × (1 + reps/30)
    const e1rm = set.weightKg * (1 + set.reps / 30);
    const existing = prMap.get(set.exerciseName);

    if (!existing || e1rm > existing.estimated1RM) {
      prMap.set(set.exerciseName, {
        exerciseName: set.exerciseName,
        muscleGroup: set.muscleGroup,
        bestWeightKg: set.weightKg,
        bestReps: set.reps,
        estimated1RM: Math.round(e1rm * 10) / 10,
        sessionId: set.workoutSessionId,
      });
    }
  }

  const prs = Array.from(prMap.values()).map((pr) => ({
    ...pr,
    achievedOn: sessionDateMap.get(pr.sessionId) ?? "",
  }));

  // Sort by muscle group then exercise name
  prs.sort((a, b) => a.muscleGroup.localeCompare(b.muscleGroup) || a.exerciseName.localeCompare(b.exerciseName));

  req.log.info({ userSessionId, prCount: prs.length }, "Fetched personal records");
  res.json(prs);
});

export default router;
