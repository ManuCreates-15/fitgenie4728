import { Router } from "express";
import { GenerateWorkoutPlanBody } from "@workspace/api-zod";

const router = Router();

type Exercise = {
  name: string;
  sets: number;
  reps: string;
  rest: string;
  muscleGroup: string;
  instructions: string;
};

type DayPlan = {
  day: string;
  type: "workout" | "rest";
  focus: string;
  exercises: Exercise[];
};

const EXERCISES: Record<string, Exercise[]> = {
  chest: [
    { name: "Barbell Bench Press", sets: 4, reps: "6-8", rest: "2-3 min", muscleGroup: "Chest", instructions: "Lie flat, grip slightly wider than shoulder-width. Lower bar to mid-chest, press up explosively." },
    { name: "Incline Dumbbell Press", sets: 3, reps: "8-12", rest: "90 sec", muscleGroup: "Upper Chest", instructions: "Set bench to 30-45 degrees. Press dumbbells from chest level to full extension." },
    { name: "Cable Flye", sets: 3, reps: "12-15", rest: "60 sec", muscleGroup: "Chest", instructions: "Stand between cables, bring hands together in a wide arc. Squeeze chest at peak." },
    { name: "Push-ups", sets: 3, reps: "15-20", rest: "60 sec", muscleGroup: "Chest", instructions: "Maintain plank position, lower chest to floor, press back up keeping core tight." },
  ],
  back: [
    { name: "Deadlift", sets: 4, reps: "4-6", rest: "3 min", muscleGroup: "Full Back", instructions: "Hip hinge movement. Keep bar close to body, drive hips forward, keep back neutral." },
    { name: "Pull-ups", sets: 4, reps: "6-10", rest: "2 min", muscleGroup: "Lats", instructions: "Hang from bar, pull elbows down and back until chin clears the bar." },
    { name: "Barbell Row", sets: 3, reps: "8-10", rest: "90 sec", muscleGroup: "Mid Back", instructions: "Hinge at hips, row bar to lower chest. Keep back parallel to floor, squeeze at top." },
    { name: "Lat Pulldown", sets: 3, reps: "10-12", rest: "75 sec", muscleGroup: "Lats", instructions: "Pull bar to upper chest with elbows driving down. Full stretch at top." },
    { name: "Seated Cable Row", sets: 3, reps: "10-12", rest: "75 sec", muscleGroup: "Mid Back", instructions: "Row handles to abdomen. Keep torso upright, squeeze shoulder blades together." },
  ],
  legs: [
    { name: "Barbell Squat", sets: 4, reps: "6-8", rest: "3 min", muscleGroup: "Quads/Glutes", instructions: "Bar on upper back, squat below parallel. Drive knees out, keep chest up, heels down." },
    { name: "Romanian Deadlift", sets: 3, reps: "8-10", rest: "2 min", muscleGroup: "Hamstrings", instructions: "Hip hinge keeping slight knee bend. Lower bar along legs until hamstring stretch, drive hips forward." },
    { name: "Leg Press", sets: 3, reps: "10-12", rest: "90 sec", muscleGroup: "Quads", instructions: "Place feet shoulder-width on platform. Lower until 90 degrees, press through heels." },
    { name: "Lunges", sets: 3, reps: "12 each", rest: "75 sec", muscleGroup: "Quads/Glutes", instructions: "Step forward, lower rear knee toward floor. Keep front shin vertical, drive back up." },
    { name: "Leg Curl", sets: 3, reps: "12-15", rest: "60 sec", muscleGroup: "Hamstrings", instructions: "Curl weight toward glutes through full range. Control the eccentric lowering phase." },
    { name: "Calf Raises", sets: 4, reps: "15-20", rest: "45 sec", muscleGroup: "Calves", instructions: "Rise onto toes fully, lower heel below platform for full stretch." },
  ],
  shoulders: [
    { name: "Overhead Press", sets: 4, reps: "6-8", rest: "2-3 min", muscleGroup: "Shoulders", instructions: "Press bar from shoulders to full lockout overhead. Core braced, no lower back arch." },
    { name: "Dumbbell Lateral Raise", sets: 3, reps: "12-15", rest: "60 sec", muscleGroup: "Side Delts", instructions: "Raise arms to shoulder height with slight elbow bend. Lead with elbows, not wrists." },
    { name: "Face Pulls", sets: 3, reps: "15-20", rest: "60 sec", muscleGroup: "Rear Delts", instructions: "Pull rope to face level with elbows high. Externally rotate at peak contraction." },
    { name: "Arnold Press", sets: 3, reps: "10-12", rest: "75 sec", muscleGroup: "Shoulders", instructions: "Start with palms facing you, rotate out as you press overhead. Controlled movement." },
  ],
  arms: [
    { name: "Barbell Curl", sets: 3, reps: "8-12", rest: "60 sec", muscleGroup: "Biceps", instructions: "Keep elbows pinned at sides, curl through full range. Squeeze at top." },
    { name: "Tricep Pushdown", sets: 3, reps: "10-15", rest: "60 sec", muscleGroup: "Triceps", instructions: "Lock elbows at sides, push rope or bar down to full extension. Squeeze triceps." },
    { name: "Hammer Curl", sets: 3, reps: "10-12", rest: "60 sec", muscleGroup: "Biceps/Brachialis", instructions: "Neutral grip curl targeting outer bicep and brachialis. Control both directions." },
    { name: "Skull Crushers", sets: 3, reps: "10-12", rest: "75 sec", muscleGroup: "Triceps", instructions: "Lower bar to forehead keeping upper arms vertical. Extend fully without locking out." },
  ],
  core: [
    { name: "Plank", sets: 3, reps: "45-60 sec", rest: "45 sec", muscleGroup: "Core", instructions: "Maintain straight line from head to heels. Brace abs, breathe normally." },
    { name: "Cable Crunch", sets: 3, reps: "15-20", rest: "45 sec", muscleGroup: "Abs", instructions: "Kneel and curl spine down, contracting abs. Weight should be felt in abs, not arms." },
    { name: "Hanging Leg Raise", sets: 3, reps: "12-15", rest: "60 sec", muscleGroup: "Lower Abs", instructions: "Hang from bar, raise legs to 90 degrees while controlling lower back." },
  ],
};

const BEGINNER_EXERCISES: Record<string, Exercise[]> = {
  chest: [
    { name: "Push-ups", sets: 3, reps: "10-15", rest: "60 sec", muscleGroup: "Chest", instructions: "Standard push-up position. Lower chest to floor, press back up." },
    { name: "Dumbbell Bench Press", sets: 3, reps: "10-12", rest: "90 sec", muscleGroup: "Chest", instructions: "Lie flat, press dumbbells from chest level to full extension." },
  ],
  back: [
    { name: "Assisted Pull-ups / Lat Pulldown", sets: 3, reps: "10-12", rest: "90 sec", muscleGroup: "Lats", instructions: "Pull bar to upper chest. Drive elbows down and back." },
    { name: "Dumbbell Row", sets: 3, reps: "10-12 each", rest: "75 sec", muscleGroup: "Back", instructions: "Brace on bench, row dumbbell to hip. Keep back flat." },
  ],
  legs: [
    { name: "Goblet Squat", sets: 3, reps: "12-15", rest: "90 sec", muscleGroup: "Quads/Glutes", instructions: "Hold dumbbell at chest, squat below parallel. Great for learning form." },
    { name: "Leg Press", sets: 3, reps: "12-15", rest: "90 sec", muscleGroup: "Quads", instructions: "Feet shoulder-width, push through full range. Safe squat alternative." },
    { name: "Walking Lunges", sets: 3, reps: "10 each", rest: "75 sec", muscleGroup: "Legs", instructions: "Alternate legs, keep front knee over ankle." },
    { name: "Calf Raises", sets: 3, reps: "15-20", rest: "45 sec", muscleGroup: "Calves", instructions: "Full range of motion, slow and controlled." },
  ],
  shoulders: [
    { name: "Dumbbell Shoulder Press", sets: 3, reps: "10-12", rest: "75 sec", muscleGroup: "Shoulders", instructions: "Press from ear level to full extension overhead." },
    { name: "Lateral Raise", sets: 3, reps: "12-15", rest: "60 sec", muscleGroup: "Side Delts", instructions: "Light weight, raise arms to shoulder height." },
  ],
  arms: [
    { name: "Dumbbell Curl", sets: 3, reps: "10-12", rest: "60 sec", muscleGroup: "Biceps", instructions: "Alternate arms or both together. Control the movement." },
    { name: "Overhead Tricep Extension", sets: 3, reps: "10-12", rest: "60 sec", muscleGroup: "Triceps", instructions: "Hold dumbbell overhead, lower behind head, extend back up." },
  ],
  core: [
    { name: "Plank", sets: 3, reps: "30-45 sec", rest: "45 sec", muscleGroup: "Core", instructions: "Keep body straight, abs braced." },
    { name: "Crunches", sets: 3, reps: "15-20", rest: "45 sec", muscleGroup: "Abs", instructions: "Controlled curl of upper back. Do not pull neck." },
    { name: "Glute Bridge", sets: 3, reps: "15", rest: "45 sec", muscleGroup: "Glutes/Core", instructions: "Lie on back, push hips up, squeeze glutes at top." },
  ],
};

function getExerciseSet(level: string): Record<string, Exercise[]> {
  return level === "beginner" ? BEGINNER_EXERCISES : EXERCISES;
}

function selectExercises(group: string, level: string, count: number): Exercise[] {
  const exSet = getExerciseSet(level);
  const list = exSet[group] ?? EXERCISES[group] ?? [];
  return list.slice(0, count);
}

function buildMuscleGainSchedule(days: number, level: string): DayPlan[] {
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const splits: DayPlan[] = [];

  const templates: Array<{ focus: string; groups: string[]; exPerGroup: number }> = [
    { focus: "Chest & Triceps", groups: ["chest", "arms"], exPerGroup: 2 },
    { focus: "Back & Biceps", groups: ["back", "arms"], exPerGroup: 2 },
    { focus: "Legs", groups: ["legs", "core"], exPerGroup: 3 },
    { focus: "Shoulders & Arms", groups: ["shoulders", "arms"], exPerGroup: 2 },
    { focus: "Upper Body", groups: ["chest", "back", "shoulders"], exPerGroup: 2 },
    { focus: "Lower Body & Core", groups: ["legs", "core"], exPerGroup: 2 },
    { focus: "Full Body", groups: ["chest", "back", "legs"], exPerGroup: 1 },
  ];

  let workoutIdx = 0;
  for (let i = 0; i < 7; i++) {
    if (workoutIdx < days) {
      const tmpl = templates[workoutIdx % templates.length];
      const exercises: Exercise[] = [];
      for (const group of tmpl.groups) {
        exercises.push(...selectExercises(group, level, tmpl.exPerGroup));
      }
      splits.push({ day: DAYS[i], type: "workout", focus: tmpl.focus, exercises });
      workoutIdx++;
    } else {
      splits.push({ day: DAYS[i], type: "rest", focus: "Active Recovery / Rest", exercises: [] });
    }
  }

  return splits;
}

function buildFatLossSchedule(days: number, level: string): DayPlan[] {
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const templates = [
    { focus: "Full Body Circuit A", groups: ["chest", "legs", "core"], exPerGroup: 2 },
    { focus: "Full Body Circuit B", groups: ["back", "legs", "shoulders"], exPerGroup: 2 },
    { focus: "Upper Body + Core", groups: ["chest", "back", "core"], exPerGroup: 2 },
    { focus: "Lower Body HIIT Style", groups: ["legs", "core"], exPerGroup: 3 },
    { focus: "Push + Core", groups: ["chest", "shoulders", "core"], exPerGroup: 2 },
    { focus: "Pull + Core", groups: ["back", "arms", "core"], exPerGroup: 2 },
    { focus: "Total Body Burn", groups: ["legs", "chest", "back"], exPerGroup: 1 },
  ];

  let workoutIdx = 0;
  const splits: DayPlan[] = [];
  for (let i = 0; i < 7; i++) {
    if (workoutIdx < days) {
      const tmpl = templates[workoutIdx % templates.length];
      const exercises: Exercise[] = [];
      for (const group of tmpl.groups) {
        const exSet = getExerciseSet(level);
        const list = exSet[group] ?? EXERCISES[group] ?? [];
        exercises.push(...list.slice(0, tmpl.exPerGroup).map(e => ({
          ...e,
          sets: level === "beginner" ? 3 : 4,
          reps: "12-15",
          rest: "45-60 sec",
        })));
      }
      splits.push({ day: DAYS[i], type: "workout", focus: tmpl.focus, exercises });
      workoutIdx++;
    } else {
      splits.push({ day: DAYS[i], type: "rest", focus: "Active Recovery / Rest", exercises: [] });
    }
  }
  return splits;
}

function buildStrengthSchedule(days: number, level: string): DayPlan[] {
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const strengthEx = getExerciseSet(level);

  const templates = [
    {
      focus: "Squat Day",
      exercises: [
        ...(strengthEx.legs ?? EXERCISES.legs).slice(0, 2).map(e => ({ ...e, sets: 5, reps: "5", rest: "3-4 min" })),
        ...(strengthEx.core ?? EXERCISES.core).slice(0, 1),
      ],
    },
    {
      focus: "Bench & Press Day",
      exercises: [
        ...(strengthEx.chest ?? EXERCISES.chest).slice(0, 2).map(e => ({ ...e, sets: 5, reps: "5", rest: "3 min" })),
        ...(strengthEx.shoulders ?? EXERCISES.shoulders).slice(0, 1).map(e => ({ ...e, sets: 3, reps: "8", rest: "2 min" })),
      ],
    },
    {
      focus: "Deadlift Day",
      exercises: [
        ...(strengthEx.back ?? EXERCISES.back).slice(0, 2).map(e => ({ ...e, sets: 5, reps: "5", rest: "3-4 min" })),
        ...(strengthEx.legs ?? EXERCISES.legs).slice(2, 4),
      ],
    },
    {
      focus: "Overhead Press Day",
      exercises: [
        ...(strengthEx.shoulders ?? EXERCISES.shoulders).slice(0, 2).map(e => ({ ...e, sets: 5, reps: "5", rest: "3 min" })),
        ...(strengthEx.arms ?? EXERCISES.arms).slice(0, 2),
      ],
    },
  ];

  let workoutIdx = 0;
  const splits: DayPlan[] = [];
  for (let i = 0; i < 7; i++) {
    if (workoutIdx < days) {
      splits.push({ day: DAYS[i], type: "workout", ...templates[workoutIdx % templates.length] });
      workoutIdx++;
    } else {
      splits.push({ day: DAYS[i], type: "rest", focus: "Rest / Light Mobility Work", exercises: [] });
    }
  }
  return splits;
}

function buildGeneralSchedule(days: number, level: string): DayPlan[] {
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const exSet = getExerciseSet(level);

  const templates = [
    { focus: "Full Body A", groups: ["chest", "back", "legs"] },
    { focus: "Full Body B", groups: ["shoulders", "arms", "core"] },
    { focus: "Push Day", groups: ["chest", "shoulders"] },
    { focus: "Pull Day", groups: ["back", "arms"] },
    { focus: "Leg Day", groups: ["legs", "core"] },
    { focus: "Upper Body", groups: ["chest", "back", "shoulders"] },
    { focus: "Conditioning", groups: ["legs", "core"] },
  ];

  let workoutIdx = 0;
  const splits: DayPlan[] = [];
  for (let i = 0; i < 7; i++) {
    if (workoutIdx < days) {
      const tmpl = templates[workoutIdx % templates.length];
      const exercises: Exercise[] = [];
      for (const group of tmpl.groups) {
        const list = exSet[group] ?? EXERCISES[group] ?? [];
        exercises.push(...list.slice(0, 2));
      }
      splits.push({ day: DAYS[i], type: "workout", focus: tmpl.focus, exercises });
      workoutIdx++;
    } else {
      splits.push({ day: DAYS[i], type: "rest", focus: "Rest Day", exercises: [] });
    }
  }
  return splits;
}

const TIPS: Record<string, string[]> = {
  muscle_gain: [
    "Eat in a calorie surplus of 200-400 calories above your TDEE for lean muscle gain.",
    "Prioritize progressive overload — increase weight or reps each week.",
    "Get 7-9 hours of sleep. Most muscle repair happens during deep sleep.",
    "Aim for 1.6-2.2g of protein per kg of bodyweight daily.",
    "Track your lifts. What gets measured gets improved.",
    "Don't skip legs — lower body training boosts testosterone and overall growth.",
  ],
  fat_loss: [
    "Eat in a calorie deficit of 300-500 calories below TDEE for sustainable fat loss.",
    "Keep protein high (1.8-2.5g/kg) to preserve muscle while cutting.",
    "Add 20-30 min of cardio on rest days to increase calorie burn.",
    "Strength training while cutting preserves muscle — don't just do cardio.",
    "Stay hydrated — often thirst is mistaken for hunger.",
    "Track your food for at least 2 weeks to build awareness of your intake.",
  ],
  strength: [
    "Follow progressive overload strictly — add 2.5kg to main lifts each session when possible.",
    "Deload every 4-6 weeks — reduce weight by 40-50% to allow full recovery.",
    "Master the big 3: Squat, Bench, and Deadlift — these build the most strength.",
    "Eat adequate calories — you cannot get stronger in a large deficit.",
    "Rest 3-5 minutes between heavy sets to allow full ATP recovery.",
    "Technique before weight — poor form leads to injury and stalled progress.",
  ],
  general_fitness: [
    "Consistency beats intensity. Showing up regularly matters more than any single workout.",
    "Mix in cardio 2-3x per week for heart health and endurance.",
    "Focus on compound movements for the most fitness per hour of training.",
    "Stretch and mobilize after every workout — 10 minutes is enough.",
    "Stay hydrated — aim for 2-3 liters of water daily.",
    "Progress at your own pace. Fitness is a lifelong journey.",
  ],
};

router.post("/workout/generate", (req, res) => {
  const parsed = GenerateWorkoutPlanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { goal, experienceLevel, workoutDaysPerWeek } = parsed.data;

  let weeklySchedule: DayPlan[];
  switch (goal) {
    case "muscle_gain":
      weeklySchedule = buildMuscleGainSchedule(workoutDaysPerWeek, experienceLevel);
      break;
    case "fat_loss":
      weeklySchedule = buildFatLossSchedule(workoutDaysPerWeek, experienceLevel);
      break;
    case "strength":
      weeklySchedule = buildStrengthSchedule(workoutDaysPerWeek, experienceLevel);
      break;
    default:
      weeklySchedule = buildGeneralSchedule(workoutDaysPerWeek, experienceLevel);
  }

  const workoutDays = weeklySchedule.filter(d => d.type === "workout");
  const totalSets = workoutDays.reduce((acc, d) => acc + d.exercises.reduce((s, e) => s + e.sets, 0), 0);
  const totalExercises = workoutDays.reduce((acc, d) => acc + d.exercises.length, 0);

  const plan = {
    goal,
    experienceLevel,
    weeklySchedule,
    tips: TIPS[goal] ?? TIPS.general_fitness,
    weeklyVolume: {
      totalSets,
      totalExercises,
      workoutDays: workoutDaysPerWeek,
      restDays: 7 - workoutDaysPerWeek,
    },
  };

  req.log.info({ goal, experienceLevel, workoutDaysPerWeek }, "Generated workout plan");
  res.json(plan);
});

export default router;
