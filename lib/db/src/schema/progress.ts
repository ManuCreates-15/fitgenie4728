import { pgTable, serial, text, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const progressTable = pgTable("progress", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  date: text("date").notNull(),
  weightKg: real("weight_kg").notNull(),
  workoutCompleted: boolean("workout_completed").notNull().default(false),
  workoutNotes: text("workout_notes"),
  benchPressKg: real("bench_press_kg"),
  squatKg: real("squat_kg"),
  deadliftKg: real("deadlift_kg"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProgressSchema = createInsertSchema(progressTable).omit({ id: true, createdAt: true });
export type InsertProgress = z.infer<typeof insertProgressSchema>;
export type Progress = typeof progressTable.$inferSelect;
