import type { PlannerState } from '../../types/planner';
import { getWeekDates } from '../../utils/dates';

// Native Widget Data Bridge (Capacitor <-> iOS WidgetKit App Group)
// Never includes database credentials, auth secrets, or private journal content.

export interface DearLifeWidgetSnapshot {
  schemaVersion: 1;
  generatedAt: string;
  theme: 'day' | 'night';
  privacy: {
    hideNutrition: boolean;
    hideFinance: boolean;
    hideWellness: boolean;
  };
  nutrition?: {
    calories: number;
    calorieGoal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  };
  hydration?: {
    amountMl: number;
    goalMl: number;
  };
  fasting?: {
    isActive: boolean;
    protocol: string;
    startedAt: string | null;
    targetHours: number;
  };
  habits?: {
    completedToday: number;
    totalToday: number;
    topStreak: number;
  };
  fitness?: { activeMinutes: number; activeGoal: number; steps: number; stepsGoal: number; weeklyWorkouts: number; weeklyGoal: number };
  reading?: {
    currentBookTitle: string | null;
    progressPct: number;
    dailyMinutes: number;
  };
}

export const WIDGET_DEEP_LINKS = {
  nutrition: 'dearlife://nutrition',
  hydration: 'dearlife://wellness?tab=hydration',
  fasting: 'dearlife://nutrition?tab=fasting',
  sleep: 'dearlife://wellness?tab=sleep',
  habits: 'dearlife://habits',
  finance: 'dearlife://finance',
  reading: 'dearlife://chapters',
  planner: 'dearlife://planner',
  fitness: 'dearlife://fitness',
} as const;

export const APP_GROUP_ID = 'group.app.dearlife.unified';
export const SNAPSHOT_STORAGE_KEY = 'dear_life_widget_snapshot_v1';

let widgetQueue: Promise<void> = Promise.resolve();
export function publishWidgetSnapshot(snapshot: DearLifeWidgetSnapshot): Promise<void> {
  widgetQueue = widgetQueue.then(() => writeWidgetSnapshot(snapshot));
  return widgetQueue;
}
async function writeWidgetSnapshot(snapshot: DearLifeWidgetSnapshot): Promise<void> {
  try {
    const safe = snapshot.privacy.hideWellness ? {...snapshot, fitness: undefined} : snapshot;
    localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(safe));
    const cap = (window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        Plugins?: {
          DearLifeWidgetBridge?: {
            updateSnapshot: (opts: { appGroupId: string; payload: string }) => Promise<void>;
          };
        };
      };
    }).Capacitor;

    if (cap?.isNativePlatform?.() && cap.Plugins?.DearLifeWidgetBridge) {
      await cap.Plugins.DearLifeWidgetBridge.updateSnapshot({
        appGroupId: APP_GROUP_ID,
        payload: JSON.stringify(safe),
      });
    }
  } catch {
    // Non-fatal on web or when native plugin is not yet linked
  }
}

export function clearWidgetSnapshot(): Promise<void> {
  widgetQueue = widgetQueue.then(removeWidgetSnapshot);
  return widgetQueue;
}
async function removeWidgetSnapshot(): Promise<void> {
  try {
    localStorage.removeItem(SNAPSHOT_STORAGE_KEY);
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { DearLifeWidgetBridge?: { clearSnapshot: (opts: {appGroupId: string}) => Promise<void> } } } }).Capacitor;
    if (cap?.isNativePlatform?.() && cap.Plugins?.DearLifeWidgetBridge) await cap.Plugins.DearLifeWidgetBridge.clearSnapshot({appGroupId: APP_GROUP_ID});
  } catch {
    // ignore
  }
}

export function fitnessWidgetMetrics(state: Pick<PlannerState,'workouts'|'stepLogs'|'fitnessSettings'>, today: string): NonNullable<DearLifeWidgetSnapshot['fitness']> {
  const week = getWeekDates(today);
  const valid = (state.workouts ?? []).filter(w => Number.isFinite(w.durationMinutes) && w.durationMinutes > 0);
  const nonnegative = (value: number | undefined, fallback: number) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
  return {
    activeMinutes: valid.filter(w => w.date === today).reduce((sum,w) => sum+w.durationMinutes,0),
    activeGoal: nonnegative(state.fitnessSettings?.dailyActiveMinutesGoal,45),
    steps: Math.round(nonnegative(state.stepLogs?.[today],0)),
    stepsGoal: Math.round(nonnegative(state.fitnessSettings?.dailyStepsGoal,8000)),
    weeklyWorkouts: new Set(valid.filter(w => week.includes(w.date)).map(w=>w.id)).size,
    weeklyGoal: Math.round(nonnegative(state.fitnessSettings?.weeklyWorkoutsGoal,5)),
  };
}
