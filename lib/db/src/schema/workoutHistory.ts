import { pgTable, serial, text, integer, real, timestamp, varchar } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const workoutSessionsTable = pgTable("workout_sessions", {
  id: serial("id").primaryKey(),
  userSessionId: varchar("user_session_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  workoutName: text("workout_name").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const workoutSetsTable = pgTable("workout_sets", {
  id: serial("id").primaryKey(),
  workoutSessionId: integer("workout_session_id")
    .notNull()
    .references(() => workoutSessionsTable.id, { onDelete: "cascade" }),
  exerciseName: text("exercise_name").notNull(),
  muscleGroup: text("muscle_group").notNull(),
  setNumber: integer("set_number").notNull(),
  reps: integer("reps").notNull(),
  weightKg: real("weight_kg").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type WorkoutSession = typeof workoutSessionsTable.$inferSelect;
export type WorkoutSet = typeof workoutSetsTable.$inferSelect;
