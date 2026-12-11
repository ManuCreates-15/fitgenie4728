import { Router } from "express";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, savedPlansTable } from "@workspace/db";

const router = Router();
const savePlanSchema = z.object({
  planType: z.enum(["workout", "diet"]),
  input: z.record(z.string(), z.unknown()),
  result: z.record(z.string(), z.unknown()),
}).refine((value) => Buffer.byteLength(JSON.stringify(value)) <= 200_000, {
  message: "Plan payload must be 200 KB or smaller",
});

router.get("/plans", async (req, res) => {
  const plans = await db.select({
    id: savedPlansTable.id,
    planType: savedPlansTable.planType,
    input: savedPlansTable.input,
    result: savedPlansTable.result,
    createdAt: savedPlansTable.createdAt,
  }).from(savedPlansTable)
    .where(eq(savedPlansTable.userId, req.user!.id))
    .orderBy(desc(savedPlansTable.createdAt))
    .limit(20);
  res.json(plans.map((plan) => ({ ...plan, createdAt: plan.createdAt.toISOString() })));
});

router.post("/plans", async (req, res) => {
  const parsed = savePlanSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid plan data", details: parsed.error.issues });
    return;
  }
  const [plan] = await db.insert(savedPlansTable).values({
    id: randomUUID(),
    userId: req.user!.id,
    planType: parsed.data.planType,
    input: parsed.data.input,
    result: parsed.data.result,
  }).returning({ id: savedPlansTable.id, planType: savedPlansTable.planType, createdAt: savedPlansTable.createdAt });
  res.status(201).json({ ...plan, createdAt: plan.createdAt.toISOString() });
});

router.get("/plans/:id", async (req, res) => {
  const [plan] = await db.select().from(savedPlansTable)
    .where(and(eq(savedPlansTable.id, req.params.id), eq(savedPlansTable.userId, req.user!.id)))
    .limit(1);
  if (!plan) {
    res.status(404).json({ error: "Plan not found" });
    return;
  }
  res.json({ ...plan, createdAt: plan.createdAt.toISOString() });
});

router.delete("/plans/:id", async (req, res) => {
  await db.delete(savedPlansTable)
    .where(and(eq(savedPlansTable.id, req.params.id), eq(savedPlansTable.userId, req.user!.id)));
  res.status(204).send();
});

export default router;
