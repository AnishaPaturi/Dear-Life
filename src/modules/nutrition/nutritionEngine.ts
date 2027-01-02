import type { FastingSession, FoodItem, FoodLog, Micronutrients } from '../../types/nutrition';

export interface DailyNutritionSummary {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number | null;
  sugarG: number | null;
  sodiumMg: number | null;
  micros: Micronutrients;
  hasAiEstimates: boolean;
}

function addNullable(a: number | null | undefined, b: number | null | undefined): number | null {
  if (a == null && b == null) return null;
  return (a ?? 0) + (b ?? 0);
}

export function scaleFoodItem(item: FoodItem, quantity: number): Omit<FoodLog, 'id' | 'loggedDate' | 'mealSlot' | 'loggedAt'> {
  const q = Math.max(0, quantity);
  const round1 = (n: number) => Math.round(n * 10) / 10;
  return {
    foodId: item.id,
    foodName: item.name,
    quantity: q,
    unit: item.servingLabel,
    calories: Math.round(item.calories * q),
    proteinG: round1(item.proteinG * q),
    carbsG: round1(item.carbsG * q),
    fatG: round1(item.fatG * q),
    fiberG: item.fiberG != null ? round1(item.fiberG * q) : null,
    sugarG: item.sugarG != null ? round1(item.sugarG * q) : null,
    sodiumMg: item.sodiumMg != null ? Math.round(item.sodiumMg * q) : null,
    micros: item.micros
      ? {
          ironMg: item.micros.ironMg != null ? round1(item.micros.ironMg * q) : null,
          calciumMg: item.micros.calciumMg != null ? Math.round(item.micros.calciumMg * q) : null,
          vitaminCMg: item.micros.vitaminCMg != null ? round1(item.micros.vitaminCMg * q) : null,
          vitaminDMcg: item.micros.vitaminDMcg != null ? round1(item.micros.vitaminDMcg * q) : null,
          potassiumMg: item.micros.potassiumMg != null ? round1(item.micros.potassiumMg * q) : null,
        }
      : undefined,
    sourceType: item.isCustom ? 'measured' : 'database',
  };
}

export function summarizeDailyNutrition(logs: FoodLog[]): DailyNutritionSummary {
  return logs.reduce<DailyNutritionSummary>(
    (acc, log) => ({
      calories: acc.calories + log.calories,
      proteinG: Math.round((acc.proteinG + log.proteinG) * 10) / 10,
      carbsG: Math.round((acc.carbsG + log.carbsG) * 10) / 10,
      fatG: Math.round((acc.fatG + log.fatG) * 10) / 10,
      fiberG: addNullable(acc.fiberG, log.fiberG),
      sugarG: addNullable(acc.sugarG, log.sugarG),
      sodiumMg: addNullable(acc.sodiumMg, log.sodiumMg),
      micros: {
        ironMg: addNullable(acc.micros.ironMg, log.micros?.ironMg),
        calciumMg: addNullable(acc.micros.calciumMg, log.micros?.calciumMg),
        vitaminCMg: addNullable(acc.micros.vitaminCMg, log.micros?.vitaminCMg),
        vitaminDMcg: addNullable(acc.micros.vitaminDMcg, log.micros?.vitaminDMcg),
        potassiumMg: addNullable(acc.micros.potassiumMg, log.micros?.potassiumMg),
      },
      hasAiEstimates: acc.hasAiEstimates || log.sourceType === 'ai_estimated',
    }),
    {
      calories: 0,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      fiberG: null,
      sugarG: null,
      sodiumMg: null,
      micros: { ironMg: null, calciumMg: null, vitaminCMg: null, vitaminDMcg: null, potassiumMg: null },
      hasAiEstimates: false,
    },
  );
}

export interface NutritionPeriodSummary {
  datesWithLogs: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  averageCalories: number;
  averageProteinG: number;
  averageCarbsG: number;
  averageFatG: number;
  hasAiEstimates: boolean;
}

export function summarizeNutritionPeriod(
  logs: FoodLog[],
  dateKeys: string[],
): NutritionPeriodSummary {
  const allowed = new Set(dateKeys.filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)));
  const periodLogs = logs.filter((log) => allowed.has(log.loggedDate));
  const byDate = new Set(periodLogs.map((log) => log.loggedDate));
  const summary = summarizeDailyNutrition(periodLogs);
  const divisor = Math.max(1, byDate.size);
  return {
    datesWithLogs: byDate.size,
    calories: summary.calories,
    proteinG: summary.proteinG,
    carbsG: summary.carbsG,
    fatG: summary.fatG,
    averageCalories: Math.round(summary.calories / divisor),
    averageProteinG: Math.round((summary.proteinG / divisor) * 10) / 10,
    averageCarbsG: Math.round((summary.carbsG / divisor) * 10) / 10,
    averageFatG: Math.round((summary.fatG / divisor) * 10) / 10,
    hasAiEstimates: summary.hasAiEstimates,
  };
}

/**
 * Computes elapsed fasting milliseconds from persisted timestamps.
 * Survives tab closes, device restarts, and offline periods.
 */
export function getFastingElapsedMs(session: FastingSession, nowMs = Date.now()): number {
  const startMs = Date.parse(session.startedAt);
  if (Number.isNaN(startMs)) return 0;

  if (session.status === 'completed' || session.status === 'cancelled') {
    // A fast ended while paused retains pausedAt until it is resumed.
    const stop = session.pausedAt ?? session.endedAt;
    const endMs = stop ? Date.parse(stop) : nowMs;
    return Math.max(0, endMs - startMs - session.accumulatedPausedMs);
  }

  if (session.status === 'paused' && session.pausedAt) {
    const pausedMs = Date.parse(session.pausedAt);
    return Math.max(0, pausedMs - startMs - session.accumulatedPausedMs);
  }

  return Math.max(0, nowMs - startMs - session.accumulatedPausedMs);
}
