import { Router } from "express";
import { CalculateBmiBody, CalculateCaloriesBody } from "@workspace/api-zod";

const router = Router();

router.post("/calculator/bmi", (req, res) => {
  const parsed = CalculateBmiBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { weightKg, heightCm } = parsed.data;
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const rounded = Math.round(bmi * 10) / 10;

  let category: string;
  let advice: string;

  if (bmi < 18.5) {
    category = "Underweight";
    advice = "You are underweight. Focus on eating in a calorie surplus with high protein to build muscle and healthy body mass.";
  } else if (bmi < 25) {
    category = "Normal Weight";
    advice = "Your BMI is in the healthy range. Focus on maintaining your weight while building strength and muscle.";
  } else if (bmi < 30) {
    category = "Overweight";
    advice = "You are slightly overweight. A moderate calorie deficit combined with strength training will help you reach a healthy BMI.";
  } else {
    category = "Obese";
    advice = "A structured fat loss program with progressive training and a controlled diet will significantly improve your health and fitness.";
  }

  const healthyWeightMin = Math.round(18.5 * heightM * heightM * 10) / 10;
  const healthyWeightMax = Math.round(24.9 * heightM * heightM * 10) / 10;

  req.log.info({ bmi: rounded, category }, "Calculated BMI");
  res.json({ bmi: rounded, category, healthyWeightMin, healthyWeightMax, advice });
});

router.post("/calculator/calories", (req, res) => {
  const parsed = CalculateCaloriesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const { weightKg, heightCm, age, gender, activityLevel, goal } = parsed.data;

  // Mifflin-St Jeor BMR
  let bmr: number;
  if (gender === "male") {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  } else {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  }

  const activityMultipliers: Record<string, number> = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
    extremely_active: 1.9,
  };

  const tdee = bmr * (activityMultipliers[activityLevel] ?? 1.55);

  let targetCalories: number;
  let goalAdjustment: string;

  switch (goal) {
    case "muscle_gain":
      targetCalories = tdee + 300;
      goalAdjustment = "+300 calorie surplus for lean muscle gain";
      break;
    case "fat_loss":
      targetCalories = tdee - 400;
      goalAdjustment = "-400 calorie deficit for sustainable fat loss (~0.4kg/week)";
      break;
    case "strength":
      targetCalories = tdee + 100;
      goalAdjustment = "+100 calorie slight surplus to fuel strength gains";
      break;
    default:
      targetCalories = tdee;
      goalAdjustment = "Maintenance calories for general fitness";
  }

  // Macro split
  const proteinG = Math.round(weightKg * 2.0);
  const fatG = Math.round(targetCalories * 0.25 / 9);
  const carbG = Math.round((targetCalories - proteinG * 4 - fatG * 9) / 4);

  req.log.info({ bmr: Math.round(bmr), tdee: Math.round(tdee), targetCalories: Math.round(targetCalories) }, "Calculated calories");
  res.json({
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetCalories: Math.round(targetCalories),
    protein: proteinG,
    carbs: carbG,
    fat: fatG,
    goalAdjustment,
  });
});

export default router;
