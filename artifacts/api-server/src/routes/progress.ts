import { Router } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, progressTable } from "@workspace/db";
import { LogProgressBody, GetProgressEntriesQueryParams, GetProgressSummaryQueryParams, DeleteProgressEntryParams } from "@workspace/api-zod";

const router = Router();

router.get("/progress", async (req, res) => {
  const parsed = GetProgressEntriesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "sessionId is required" });
    return;
  }

  const { limit } = parsed.data;
  const sessionId = req.user!.id;
  const entries = await db
    .select()
    .from(progressTable)
    .where(eq(progressTable.sessionId, sessionId))
    .orderBy(desc(progressTable.date))
    .limit(limit ?? 100);

  res.json(entries.map(e => ({
    ...e,
    createdAt: e.createdAt.toISOString(),
  })));
});

router.post("/progress", async (req, res) => {
  const parsed = LogProgressBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const data = parsed.data;
  const [entry] = await db.insert(progressTable).values({
    sessionId: req.user!.id,
    date: data.date,
    weightKg: data.weightKg,
    workoutCompleted: data.workoutCompleted ?? false,
    workoutNotes: data.workoutNotes ?? null,
    benchPressKg: data.benchPressKg ?? null,
    squatKg: data.squatKg ?? null,
    deadliftKg: data.deadliftKg ?? null,
  }).returning();

  req.log.info({ sessionId: req.user!.id, date: data.date }, "Logged progress entry");
  res.status(201).json({ ...entry, createdAt: entry.createdAt.toISOString() });
});

router.get("/progress/summary", async (req, res) => {
  const parsed = GetProgressSummaryQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "sessionId is required" });
    return;
  }

  const sessionId = req.user!.id;
  const entries = await db
    .select()
    .from(progressTable)
    .where(eq(progressTable.sessionId, sessionId))
    .orderBy(progressTable.date);

  const totalEntries = entries.length;
  const workoutsCompleted = entries.filter(e => e.workoutCompleted).length;
  const startWeight = entries.length > 0 ? entries[0].weightKg : null;
  const currentWeight = entries.length > 0 ? entries[entries.length - 1].weightKg : null;
  const weightChange = startWeight !== null && currentWeight !== null ? Math.round((currentWeight - startWeight) * 10) / 10 : null;

  const weightHistory = entries.map(e => ({ date: e.date, weight: e.weightKg }));
  const strengthHistory = entries
    .filter(e => e.benchPressKg !== null || e.squatKg !== null || e.deadliftKg !== null)
    .map(e => ({
      date: e.date,
      benchPressKg: e.benchPressKg,
      squatKg: e.squatKg,
      deadliftKg: e.deadliftKg,
    }));

  res.json({ totalEntries, workoutsCompleted, startWeight, currentWeight, weightChange, weightHistory, strengthHistory });
});

router.delete("/progress/:id", async (req, res) => {
  const parsed = DeleteProgressEntryParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  await db.delete(progressTable).where(and(eq(progressTable.id, parsed.data.id), eq(progressTable.sessionId, req.user!.id)));
  req.log.info({ id: parsed.data.id }, "Deleted progress entry");
  res.status(204).send();
});

export default router;
