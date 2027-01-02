// Unified Nutrition, Kitchen, Fasting & Body Tracking Types

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snacks' | 'custom';
export type NutritionSourceType = 'measured' | 'database' | 'ai_estimated';

export interface Micronutrients {
  ironMg?: number | null;
  calciumMg?: number | null;
  vitaminCMg?: number | null;
  vitaminDMcg?: number | null;
  potassiumMg?: number | null;
}

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  aliases?: string[];
  servingSizeG: number;
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
  micros?: Micronutrients;
  barcode?: string | null;
  isCustom?: boolean;
}

export interface FoodLog {
  id: string;
  loggedDate: string; // YYYY-MM-DD
  mealSlot: MealSlot;
  foodId?: string | null;
  foodName: string;
  quantity: number;
  unit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
  micros?: Micronutrients;
  sourceType: NutritionSourceType;
  loggedAt: string;
}

export interface NutritionGoals {
  calorieGoal: number;
  proteinGoalG: number;
  carbsGoalG: number;
  fatGoalG: number;
  fiberGoalG: number;
}

export interface Recipe {
  id: string;
  name: string;
  servings: number;
  ingredients: Array<{ name: string; quantity: string; calories?: number }>;
  instructions: string;
  caloriesPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
  isFavorite: boolean;
}

export interface MealPlanEntry {
  id: string;
  planDate: string; // YYYY-MM-DD
  mealSlot: Exclude<MealSlot, 'custom'>;
  title: string;
  recipeId?: string | null;
  calories?: number | null;
  isConsumed: boolean;
}

export interface PantryItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  expiresAt?: string | null;
}

export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  isChecked: boolean;
  estimatedCostMinor?: number | null;
  linkedTransactionId?: string | null;
}

export type FastingStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface FastingSession {
  id: string;
  protocol: string; // e.g. '16:8', '18:6', '14:10', 'custom'
  targetHours: number;
  startedAt: string; // ISO
  pausedAt?: string | null;
  accumulatedPausedMs: number;
  endedAt?: string | null;
  status: FastingStatus;
  notes?: string;
}

export interface BodyMeasurement {
  id: string;
  measuredDate: string; // YYYY-MM-DD
  weightKg?: number | null;
  bodyFatPct?: number | null;
  waistCm?: number | null;
  chestCm?: number | null;
  hipsCm?: number | null;
  notes?: string;
}
