import { Router } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, userProfilesTable } from "@workspace/db";

const router = Router();

const profileSchema = z.object({
  displayName: z.string().trim().max(100).nullable().optional(),
  heightCm: z.number().min(100).max(250).nullable().optional(),
  weightKg: z.number().min(30).max(300).nullable().optional(),
  age: z.number().int().min(13).max(100).nullable().optional(),
  gender: z.enum(["male", "female", "other"]).nullable().optional(),
  fitnessGoal: z.enum(["muscle_gain", "fat_loss", "strength", "general_fitness"]).nullable().optional(),
  experienceLevel: z.enum(["beginner", "intermediate", "advanced"]).nullable().optional(),
  workoutDaysPerWeek: z.number().int().min(2).max(7).nullable().optional(),
  dietType: z.enum(["vegetarian", "eggetarian", "non_vegetarian"]).nullable().optional(),
  dailyBudget: z.enum(["low", "medium", "high"]).nullable().optional(),
});

router.get("/profile", async (req, res) => {
  const [profile] = await db.select().from(userProfilesTable)
    .where(eq(userProfilesTable.userId, req.user!.id)).limit(1);
  res.json({ profile: profile ?? null });
});

router.put("/profile", async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid profile data", details: parsed.error.issues });
    return;
  }
  const values = parsed.data;
  const [profile] = await db.insert(userProfilesTable)
    .values({ userId: req.user!.id, ...values })
    .onConflictDoUpdate({
      target: userProfilesTable.userId,
      set: { ...values, updatedAt: new Date() },
    }).returning();
  res.json({ profile });
});

export default router;
