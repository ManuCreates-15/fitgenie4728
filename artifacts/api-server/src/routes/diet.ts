import { Router } from "express";
import { GenerateIndianDietPlanBody } from "@workspace/api-zod";

const router = Router();

type FoodItem = {
  name: string;
  quantity: string;
  protein: number;
  calories: number;
  carbs: number;
  fat: number;
};

type Meal = {
  name: string;
  time: string;
  items: FoodItem[];
  totalProtein: number;
  totalCalories: number;
  totalCarbs: number;
  totalFat: number;
};

function sumMacros(items: FoodItem[]) {
  return {
    totalProtein: Math.round(items.reduce((s, i) => s + i.protein, 0) * 10) / 10,
    totalCalories: Math.round(items.reduce((s, i) => s + i.calories, 0)),
    totalCarbs: Math.round(items.reduce((s, i) => s + i.carbs, 0) * 10) / 10,
    totalFat: Math.round(items.reduce((s, i) => s + i.fat, 0) * 10) / 10,
  };
}

function meal(name: string, time: string, items: FoodItem[]): Meal {
  return { name, time, items, ...sumMacros(items) };
}

// ─── Food library (per realistic serving) ────────────────────────────────────

const FOODS = {
  // Protein sources
  soyaChunks50g:      { name: "Soya Chunks (cooked)",      quantity: "50g dry",      protein: 25,  calories: 171, carbs: 10, fat: 0.5 },
  soyaChunks30g:      { name: "Soya Chunks (cooked)",      quantity: "30g dry",      protein: 15,  calories: 102, carbs: 6,  fat: 0.3 },
  eggs2:              { name: "Whole Eggs",                 quantity: "2 eggs",       protein: 12,  calories: 144, carbs: 0.7,fat: 10  },
  eggs3:              { name: "Whole Eggs",                 quantity: "3 eggs",       protein: 18,  calories: 216, carbs: 1,  fat: 15  },
  eggWhites3:         { name: "Egg Whites",                 quantity: "3 whites",     protein: 10.5,calories: 51,  carbs: 0.8,fat: 0.1 },
  chanaDal100g:       { name: "Chana Dal (cooked)",         quantity: "100g dry",     protein: 22,  calories: 360, carbs: 60, fat: 5   },
  chanaDal70g:        { name: "Chana Dal (cooked)",         quantity: "70g dry",      protein: 15,  calories: 252, carbs: 42, fat: 3.5 },
  moongDal80g:        { name: "Moong Dal (cooked)",         quantity: "80g dry",      protein: 18,  calories: 280, carbs: 48, fat: 1   },
  moongDal60g:        { name: "Moong Dal (cooked)",         quantity: "60g dry",      protein: 14,  calories: 210, carbs: 36, fat: 0.8 },
  paneer100g:         { name: "Paneer",                     quantity: "100g",         protein: 18,  calories: 265, carbs: 1.5,fat: 21  },
  paneer80g:          { name: "Paneer",                     quantity: "80g",          protein: 14,  calories: 212, carbs: 1.2,fat: 17  },
  chickenBreast150g:  { name: "Chicken Breast (grilled)",   quantity: "150g",         protein: 45,  calories: 248, carbs: 0,  fat: 5   },
  chickenBreast100g:  { name: "Chicken Breast (grilled)",   quantity: "100g",         protein: 30,  calories: 165, carbs: 0,  fat: 3.5 },
  tunacan:            { name: "Canned Tuna (in water)",     quantity: "1 can (185g)", protein: 44,  calories: 191, carbs: 0,  fat: 1   },
  rajma100g:          { name: "Rajma (Kidney Beans, cooked)", quantity: "100g dry",   protein: 24,  calories: 337, carbs: 60, fat: 1.5 },
  rajma70g:           { name: "Rajma (Kidney Beans, cooked)", quantity: "70g dry",    protein: 17,  calories: 236, carbs: 42, fat: 1   },

  // Carb sources
  oats80g:            { name: "Oats",                       quantity: "80g",          protein: 10,  calories: 310, carbs: 54, fat: 5   },
  oats60g:            { name: "Oats",                       quantity: "60g",          protein: 7.5, calories: 233, carbs: 40, fat: 4   },
  brownRice100g:      { name: "Brown Rice (cooked)",         quantity: "100g dry",     protein: 7,   calories: 370, carbs: 77, fat: 2   },
  whiteRice80g:       { name: "White Rice (cooked)",         quantity: "80g dry",      protein: 5.5, calories: 290, carbs: 64, fat: 0.5 },
  roti2:              { name: "Whole Wheat Roti",            quantity: "2 rotis",      protein: 6,   calories: 200, carbs: 40, fat: 3   },
  roti3:              { name: "Whole Wheat Roti",            quantity: "3 rotis",      protein: 9,   calories: 300, carbs: 60, fat: 4.5 },
  poha1bowl:          { name: "Poha (flattened rice)",       quantity: "1 bowl (60g)", protein: 3,   calories: 220, carbs: 46, fat: 2   },
  upma1bowl:          { name: "Vegetable Upma",              quantity: "1 bowl",       protein: 5,   calories: 250, carbs: 45, fat: 6   },
  banana:             { name: "Banana",                      quantity: "1 medium",     protein: 1.5, calories: 105, carbs: 27, fat: 0.3 },
  banana2:            { name: "Banana",                      quantity: "2 medium",     protein: 3,   calories: 210, carbs: 54, fat: 0.6 },
  sweetPotato150g:    { name: "Sweet Potato (boiled)",       quantity: "150g",         protein: 3,   calories: 130, carbs: 30, fat: 0.2 },
  bread2slice:        { name: "Whole Wheat Bread",           quantity: "2 slices",     protein: 7,   calories: 160, carbs: 30, fat: 2   },

  // Fat sources
  peanuts30g:         { name: "Roasted Peanuts",             quantity: "30g",          protein: 7.5, calories: 175, carbs: 5,  fat: 14  },
  peanutButter2tbsp:  { name: "Peanut Butter",               quantity: "2 tbsp (32g)", protein: 8,   calories: 191, carbs: 7,  fat: 16  },
  almonds20g:         { name: "Almonds",                     quantity: "20g (14 pcs)", protein: 4,   calories: 116, carbs: 4,  fat: 10  },
  ghee1tsp:           { name: "Ghee",                        quantity: "1 tsp",        protein: 0,   calories: 42,  carbs: 0,  fat: 5   },

  // Veggies / extras (low cal, adds volume)
  vegSabzi:           { name: "Mixed Vegetable Sabzi",       quantity: "1 bowl",       protein: 3,   calories: 80,  carbs: 12, fat: 3   },
  salad:              { name: "Cucumber & Tomato Salad",     quantity: "1 bowl",       protein: 1.5, calories: 40,  carbs: 8,  fat: 0.5 },
  curd150g:           { name: "Curd (Low-fat)",              quantity: "150g",         protein: 5,   calories: 75,  carbs: 7,  fat: 1.5 },
  milk250ml:          { name: "Toned Milk",                  quantity: "250ml",        protein: 8.5, calories: 125, carbs: 12, fat: 3   },
  wheyScoop:          { name: "Whey Protein Shake",          quantity: "1 scoop (30g)",protein: 24,  calories: 120, carbs: 3,  fat: 1.5 },
  chana100g:          { name: "Boiled Chana (Chickpeas)",    quantity: "100g",         protein: 9,   calories: 164, carbs: 27, fat: 2.5 },
  sprouts1bowl:       { name: "Moong Sprouts",               quantity: "1 bowl (80g)", protein: 5,   calories: 60,  carbs: 11, fat: 0.4 },
};

type Goal = "muscle_gain" | "fat_loss" | "maintenance";
type DietType = "vegetarian" | "eggetarian" | "non_vegetarian";
type Budget = "low" | "medium" | "high";

function buildMuscleGainVeg(budget: Budget): Meal[] {
  const proteinBreakfast = budget === "low"
    ? [FOODS.soyaChunks30g, FOODS.moongDal60g]
    : budget === "medium"
    ? [FOODS.paneer80g, FOODS.soyaChunks30g]
    : [FOODS.paneer100g, FOODS.soyaChunks50g];

  return [
    meal("Breakfast", "7:00 AM", [FOODS.oats80g, ...proteinBreakfast, FOODS.banana]),
    meal("Mid-Morning Snack", "10:00 AM", [FOODS.chana100g, FOODS.almonds20g]),
    meal("Lunch", "1:00 PM", [FOODS.roti3, FOODS.chanaDal100g, FOODS.vegSabzi, FOODS.curd150g]),
    meal("Pre-Workout Snack", "4:00 PM", [FOODS.banana2, FOODS.peanutButter2tbsp]),
    meal("Post-Workout", "6:30 PM", budget === "high" ? [FOODS.wheyScoop, FOODS.milk250ml] : [FOODS.soyaChunks50g, FOODS.milk250ml]),
    meal("Dinner", "8:30 PM", [FOODS.brownRice100g, FOODS.rajma100g, FOODS.vegSabzi, FOODS.salad]),
  ];
}

function buildMuscleGainEgg(budget: Budget): Meal[] {
  return [
    meal("Breakfast", "7:00 AM", [FOODS.oats80g, FOODS.eggs3, FOODS.banana]),
    meal("Mid-Morning Snack", "10:00 AM", [FOODS.chana100g, FOODS.peanuts30g]),
    meal("Lunch", "1:00 PM", [FOODS.roti3, FOODS.chanaDal100g, FOODS.vegSabzi, FOODS.curd150g]),
    meal("Pre-Workout Snack", "4:00 PM", [FOODS.banana2, FOODS.eggWhites3]),
    meal("Post-Workout", "6:30 PM", budget === "high" ? [FOODS.wheyScoop, FOODS.milk250ml] : [FOODS.eggs2, FOODS.milk250ml]),
    meal("Dinner", "8:30 PM", [FOODS.brownRice100g, FOODS.moongDal80g, FOODS.vegSabzi, FOODS.salad]),
  ];
}

function buildMuscleGainNonVeg(budget: Budget): Meal[] {
  const protein = budget === "low"
    ? FOODS.eggs3
    : budget === "medium"
    ? FOODS.chickenBreast100g
    : FOODS.chickenBreast150g;

  return [
    meal("Breakfast", "7:00 AM", [FOODS.oats80g, FOODS.eggs3, FOODS.banana]),
    meal("Mid-Morning Snack", "10:00 AM", [FOODS.chana100g, FOODS.almonds20g]),
    meal("Lunch", "1:00 PM", [FOODS.roti3, protein, FOODS.vegSabzi, FOODS.salad]),
    meal("Pre-Workout Snack", "4:00 PM", [FOODS.banana2, FOODS.peanutButter2tbsp]),
    meal("Post-Workout", "6:30 PM", budget === "high" ? [FOODS.wheyScoop, FOODS.milk250ml] : [FOODS.eggs2, FOODS.milk250ml]),
    meal("Dinner", "8:30 PM", [FOODS.brownRice100g, budget === "high" ? FOODS.tunacan : FOODS.chanaDal70g, FOODS.vegSabzi, FOODS.salad]),
  ];
}

function buildFatLossVeg(budget: Budget): Meal[] {
  return [
    meal("Breakfast", "7:30 AM", [FOODS.oats60g, FOODS.soyaChunks30g, FOODS.curd150g]),
    meal("Mid-Morning Snack", "10:30 AM", [FOODS.sprouts1bowl, FOODS.salad]),
    meal("Lunch", "1:00 PM", [FOODS.roti2, budget === "low" ? FOODS.moongDal60g : FOODS.paneer80g, FOODS.vegSabzi, FOODS.salad]),
    meal("Evening Snack", "4:30 PM", [FOODS.chana100g]),
    meal("Dinner", "7:30 PM", [FOODS.moongDal80g, FOODS.vegSabzi, FOODS.salad]),
  ];
}

function buildFatLossEgg(budget: Budget): Meal[] {
  return [
    meal("Breakfast", "7:30 AM", [FOODS.oats60g, FOODS.eggs2, FOODS.curd150g]),
    meal("Mid-Morning Snack", "10:30 AM", [FOODS.sprouts1bowl, FOODS.salad]),
    meal("Lunch", "1:00 PM", [FOODS.roti2, FOODS.chanaDal70g, FOODS.vegSabzi, FOODS.salad]),
    meal("Evening Snack", "4:30 PM", [FOODS.eggWhites3, FOODS.chana100g]),
    meal("Dinner", "7:30 PM", [FOODS.moongDal60g, FOODS.vegSabzi, FOODS.salad]),
  ];
}

function buildFatLossNonVeg(budget: Budget): Meal[] {
  return [
    meal("Breakfast", "7:30 AM", [FOODS.oats60g, FOODS.eggs2, FOODS.curd150g]),
    meal("Mid-Morning Snack", "10:30 AM", [FOODS.sprouts1bowl, FOODS.salad]),
    meal("Lunch", "1:00 PM", [FOODS.roti2, FOODS.chickenBreast100g, FOODS.vegSabzi, FOODS.salad]),
    meal("Evening Snack", "4:30 PM", [FOODS.chana100g]),
    meal("Dinner", "7:30 PM", budget === "high" ? [FOODS.tunacan, FOODS.vegSabzi, FOODS.salad] : [FOODS.chanaDal70g, FOODS.vegSabzi, FOODS.salad]),
  ];
}

function buildMaintenanceVeg(budget: Budget): Meal[] {
  return [
    meal("Breakfast", "8:00 AM", [budget === "low" ? FOODS.poha1bowl : FOODS.upma1bowl, FOODS.curd150g, FOODS.banana]),
    meal("Mid-Morning Snack", "10:30 AM", [FOODS.peanuts30g, FOODS.milk250ml]),
    meal("Lunch", "1:00 PM", [FOODS.roti2, FOODS.chanaDal70g, FOODS.vegSabzi, FOODS.salad]),
    meal("Evening Snack", "4:30 PM", [FOODS.sweetPotato150g, FOODS.sprouts1bowl]),
    meal("Dinner", "8:00 PM", [FOODS.whiteRice80g, FOODS.rajma70g, FOODS.vegSabzi]),
  ];
}

function buildMaintenanceEgg(budget: Budget): Meal[] {
  return [
    meal("Breakfast", "8:00 AM", [FOODS.bread2slice, FOODS.eggs2, FOODS.curd150g, FOODS.banana]),
    meal("Mid-Morning Snack", "10:30 AM", [FOODS.peanuts30g, FOODS.milk250ml]),
    meal("Lunch", "1:00 PM", [FOODS.roti2, FOODS.chanaDal70g, FOODS.vegSabzi, FOODS.salad]),
    meal("Evening Snack", "4:30 PM", [FOODS.sweetPotato150g]),
    meal("Dinner", "8:00 PM", [FOODS.whiteRice80g, FOODS.moongDal60g, FOODS.vegSabzi]),
  ];
}

function buildMaintenanceNonVeg(budget: Budget): Meal[] {
  return [
    meal("Breakfast", "8:00 AM", [FOODS.bread2slice, FOODS.eggs2, FOODS.curd150g, FOODS.banana]),
    meal("Mid-Morning Snack", "10:30 AM", [FOODS.peanuts30g, FOODS.milk250ml]),
    meal("Lunch", "1:00 PM", [FOODS.roti2, FOODS.chickenBreast100g, FOODS.vegSabzi, FOODS.salad]),
    meal("Evening Snack", "4:30 PM", [FOODS.sweetPotato150g]),
    meal("Dinner", "8:00 PM", [FOODS.whiteRice80g, FOODS.chanaDal70g, FOODS.vegSabzi]),
  ];
}

const TIPS: Record<string, string[]> = {
  muscle_gain: [
    "Soya chunks are one of the cheapest high-protein foods in India — 50g dry gives 25g protein for under Rs 5.",
    "Eat every 3-4 hours to keep amino acids available for muscle synthesis.",
    "Add ghee to your dal — healthy fats support testosterone and joint health.",
    "Chana and rajma are your best plant-based protein + carb combos for muscle gain.",
    "Post-workout window matters — have protein within 45 minutes of finishing your session.",
    "Track your protein daily. Most Indian diets are carb-heavy and protein-deficient.",
  ],
  fat_loss: [
    "Moong dal is a fat-loss superfood — high protein, low calories, easy to digest.",
    "Eat your largest meal at lunch — Indian metabolism is most active midday.",
    "Sprouts are a free protein upgrade — soak overnight, rinse, and eat raw.",
    "Avoid maida (refined flour) — replace with whole wheat roti or oats entirely.",
    "Drink 3-4 liters of water daily. Most hunger pangs are actually dehydration.",
    "Sabzi with minimal oil keeps meals high in volume and very low in calories.",
  ],
  maintenance: [
    "A balanced thali with dal, sabzi, roti, and curd covers all your macro bases.",
    "Curd is a probiotic powerhouse — have it daily for gut health and digestion.",
    "Seasonal fruits and vegetables are both cheaper and more nutritious in India.",
    "Peanuts are a smart, budget-friendly fat and protein source for snacking.",
    "Cook in batches — dal and sabzi keep well and save time on busy days.",
  ],
};

const SHOPPING: Record<string, Record<string, string[]>> = {
  vegetarian: {
    low: ["Soya chunks (1kg bag)", "Chana dal (1kg)", "Moong dal (500g)", "Oats (500g)", "Whole wheat flour (atta, 5kg)", "Brown rice (1kg)", "Rajma (500g)", "Mixed vegetables", "Curd (1kg pack)", "Toned milk (1L)", "Peanuts (500g)", "Bananas", "Ghee (small)"],
    medium: ["All low items", "Paneer (200g pack)", "Almonds (250g)", "Peanut butter (500g jar)", "Sweet potatoes", "Sprouts (or soak moong)", "Cucumber, tomatoes"],
    high: ["All medium items", "Whey protein (1kg)", "Almonds (500g)", "Extra paneer"],
  },
  eggetarian: {
    low: ["Eggs (1 tray, 30 eggs)", "Chana dal (1kg)", "Moong dal (500g)", "Oats (500g)", "Whole wheat flour (5kg)", "Brown rice (1kg)", "Rajma (500g)", "Mixed vegetables", "Curd (1kg)", "Toned milk (1L)", "Peanuts (500g)", "Bananas"],
    medium: ["All low items", "Peanut butter (500g)", "Almonds (250g)", "Sweet potatoes", "Whole wheat bread", "Sprouts"],
    high: ["All medium items", "Whey protein (1kg)", "Extra eggs (2 trays)"],
  },
  non_vegetarian: {
    low: ["Eggs (1 tray, 30 eggs)", "Chana dal (1kg)", "Moong dal (500g)", "Oats (500g)", "Whole wheat flour (5kg)", "Brown rice (1kg)", "Mixed vegetables", "Curd (1kg)", "Toned milk (1L)", "Peanuts (500g)", "Bananas"],
    medium: ["All low items", "Chicken breast (500g)", "Peanut butter (500g)", "Almonds (250g)", "Sweet potatoes", "Whole wheat bread", "Sprouts"],
    high: ["All medium items", "Whey protein (1kg)", "Canned tuna (4-6 cans)", "Extra chicken (1kg)", "Almonds (500g)"],
  },
};

router.post("/diet/indian", (req, res) => {
  const parsed = GenerateIndianDietPlanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { weightKg, goal, budget, dietType } = parsed.data;
  let meals: Meal[];

  if (goal === "muscle_gain") {
    if (dietType === "vegetarian") meals = buildMuscleGainVeg(budget);
    else if (dietType === "eggetarian") meals = buildMuscleGainEgg(budget);
    else meals = buildMuscleGainNonVeg(budget);
  } else if (goal === "fat_loss") {
    if (dietType === "vegetarian") meals = buildFatLossVeg(budget);
    else if (dietType === "eggetarian") meals = buildFatLossEgg(budget);
    else meals = buildFatLossNonVeg(budget);
  } else {
    if (dietType === "vegetarian") meals = buildMaintenanceVeg(budget);
    else if (dietType === "eggetarian") meals = buildMaintenanceEgg(budget);
    else meals = buildMaintenanceNonVeg(budget);
  }

  const dailyTotals = {
    calories: meals.reduce((s, m) => s + m.totalCalories, 0),
    protein: Math.round(meals.reduce((s, m) => s + m.totalProtein, 0) * 10) / 10,
    carbs: Math.round(meals.reduce((s, m) => s + m.totalCarbs, 0) * 10) / 10,
    fat: Math.round(meals.reduce((s, m) => s + m.totalFat, 0) * 10) / 10,
  };

  req.log.info({ goal, dietType, budget, weightKg }, "Generated Indian diet plan");
  res.json({
    goal,
    dietType,
    budget,
    meals,
    dailyTotals,
    tips: TIPS[goal] ?? TIPS.maintenance,
    shoppingList: SHOPPING[dietType]?.[budget] ?? [],
  });
});

export default router;
