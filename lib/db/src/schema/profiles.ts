import { pgTable, text, varchar, integer, real, jsonb, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const userProfilesTable = pgTable("user_profiles", {
  userId: varchar("user_id").primaryKey().references(() => usersTable.id, { onDelete: "cascade" }),
  displayName: text("display_name"),
  heightCm: real("height_cm"),
  weightKg: real("weight_kg"),
  age: integer("age"),
  gender: varchar("gender", { length: 20 }),
  fitnessGoal: varchar("fitness_goal", { length: 40 }),
  experienceLevel: varchar("experience_level", { length: 30 }),
  workoutDaysPerWeek: integer("workout_days_per_week"),
  dietType: varchar("diet_type", { length: 30 }),
  dailyBudget: varchar("daily_budget", { length: 20 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const savedPlansTable = pgTable("saved_plans", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  planType: varchar("plan_type", { length: 30 }).notNull(),
  input: jsonb("input").notNull(),
  result: jsonb("result").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type UserProfile = typeof userProfilesTable.$inferSelect;
export type SavedPlan = typeof savedPlansTable.$inferSelect;
