import { Router } from "express";
import { eq, desc, sql, and } from "drizzle-orm";
import { db, workoutSessionsTable, workoutSetsTable } from "@workspace/db";
import {
  LogWorkoutSessionBody,
  GetWorkoutSessionsQueryParams,
  GetWorkoutSessionParams,
  DeleteWorkoutSessionParams,
  GetVolumeHistoryQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/workout/sessions", async (req, res) => {
  const parsed = GetWorkoutSessionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "userSessionId is required" });
    return;
  }
  const { limit } = parsed.data;
  const userSessionId = req.user!.id;

  const sessions = await db
    .select()
    .from(workoutSessionsTable)
    .where(eq(workoutSessionsTable.userSessionId, userSessionId))
    .orderBy(desc(workoutSessionsTable.date))
    .limit(limit ?? 100);

  const sessionIds = sessions.map((s) => s.id);
  if (sessionIds.length === 0) {
    res.json([]);
    return;
  }

  const allSets = await db
    .select()
    .from(workoutSetsTable)
    .where(
      sql`${workoutSetsTable.workoutSessionId} = ANY(ARRAY[${sql.join(sessionIds.map((id) => sql`${id}`), sql`, `)}]::int[])`
    );

  const setsBySession = new Map<number, typeof allSets>();
  for (const s of allSets) {
    if (!setsBySession.has(s.workoutSessionId)) setsBySession.set(s.workoutSessionId, []);
    setsBySession.get(s.workoutSessionId)!.push(s);
  }

  const summaries = sessions.map((session) => {
    const sets = setsBySession.get(session.id) ?? [];
    const totalSets = sets.length;
    const totalVolume = sets.reduce((acc, s) => acc + s.reps * s.weightKg, 0);
    const exerciseCount = new Set(sets.map((s) => s.exerciseName)).size;
    return {
      ...session,
      createdAt: session.createdAt.toISOString(),
      totalSets,
      totalVolume: Math.round(totalVolume * 10) / 10,
      exerciseCount,
    };
  });

  res.json(summaries);
});

router.post("/workout/sessions", async (req, res) => {
  const parsed = LogWorkoutSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { date, workoutName, notes, exercises } = parsed.data;
  const userSessionId = req.user!.id;

  const [session] = await db
    .insert(workoutSessionsTable)
    .values({ userSessionId, date, workoutName, notes: notes ?? null })
    .returning();

  const setsToInsert = exercises.flatMap((ex) =>
    ex.sets.map((s, idx) => ({
      workoutSessionId: session.id,
      exerciseName: ex.exerciseName,
      muscleGroup: ex.muscleGroup,
      setNumber: idx + 1,
      reps: s.reps,
      weightKg: s.weightKg,
    }))
  );

  const insertedSets = setsToInsert.length > 0
    ? await db.insert(workoutSetsTable).values(setsToInsert).returning()
    : [];

  type InsertedSet = (typeof insertedSets)[number];
  const exerciseGroups = exercises.map((ex) => {
    const exSets = insertedSets.filter((s: InsertedSet) => s.exerciseName === ex.exerciseName);
    return {
      exerciseName: ex.exerciseName,
      muscleGroup: ex.muscleGroup,
      sets: exSets.map((s: InsertedSet) => ({
        id: s.id,
        exerciseName: s.exerciseName,
        muscleGroup: s.muscleGroup,
        setNumber: s.setNumber,
        reps: s.reps,
        weightKg: s.weightKg,
      })),
    };
  });

  req.log.info({ userSessionId, date, workoutName, exerciseCount: exercises.length }, "Logged workout session");
  res.status(201).json({ ...session, createdAt: session.createdAt.toISOString(), exercises: exerciseGroups });
});

router.get("/workout/sessions/:id", async (req, res) => {
  const parsed = GetWorkoutSessionParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const session = await db
    .select()
    .from(workoutSessionsTable)
    .where(and(eq(workoutSessionsTable.id, parsed.data.id), eq(workoutSessionsTable.userSessionId, req.user!.id)))
    .limit(1);

  if (session.length === 0) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const sets = await db
    .select()
    .from(workoutSetsTable)
    .where(eq(workoutSetsTable.workoutSessionId, parsed.data.id))
    .orderBy(workoutSetsTable.exerciseName, workoutSetsTable.setNumber);

  const grouped = new Map<string, typeof sets>();
  for (const s of sets) {
    if (!grouped.has(s.exerciseName)) grouped.set(s.exerciseName, []);
    grouped.get(s.exerciseName)!.push(s);
  }

  const exercises = Array.from(grouped.entries()).map(([name, exSets]) => ({
    exerciseName: name,
    muscleGroup: exSets[0].muscleGroup,
    sets: exSets.map((s) => ({
      id: s.id,
      exerciseName: s.exerciseName,
      muscleGroup: s.muscleGroup,
      setNumber: s.setNumber,
      reps: s.reps,
      weightKg: s.weightKg,
    })),
  }));

  res.json({ ...session[0], createdAt: session[0].createdAt.toISOString(), exercises });
});

router.delete("/workout/sessions/:id", async (req, res) => {
  const parsed = DeleteWorkoutSessionParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  await db.delete(workoutSessionsTable).where(and(eq(workoutSessionsTable.id, parsed.data.id), eq(workoutSessionsTable.userSessionId, req.user!.id)));
  req.log.info({ id: parsed.data.id }, "Deleted workout session");
  res.status(204).send();
});

router.get("/workout/volume", async (req, res) => {
  const parsed = GetVolumeHistoryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "userSessionId is required" });
    return;
  }

  const { userSessionId } = parsed.data;

  const sessions = await db
    .select()
    .from(workoutSessionsTable)
    .where(eq(workoutSessionsTable.userSessionId, userSessionId))
    .orderBy(workoutSessionsTable.date);

  if (sessions.length === 0) {
    res.json([]);
    return;
  }

  const sessionIds = sessions.map((s) => s.id);
  const allSets = await db
    .select()
    .from(workoutSetsTable)
    .where(
      sql`${workoutSetsTable.workoutSessionId} = ANY(ARRAY[${sql.join(sessionIds.map((id) => sql`${id}`), sql`, `)}]::int[])`
    );

  const setsBySession = new Map<number, typeof allSets>();
  for (const s of allSets) {
    if (!setsBySession.has(s.workoutSessionId)) setsBySession.set(s.workoutSessionId, []);
    setsBySession.get(s.workoutSessionId)!.push(s);
  }

  const dataPoints = sessions.map((session) => {
    const sets = setsBySession.get(session.id) ?? [];
    return {
      date: session.date,
      totalVolume: Math.round(sets.reduce((acc, s) => acc + s.reps * s.weightKg, 0) * 10) / 10,
      totalSets: sets.length,
      exerciseCount: new Set(sets.map((s) => s.exerciseName)).size,
    };
  });

  res.json(dataPoints);
});

export default router;
