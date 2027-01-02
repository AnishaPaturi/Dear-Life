import { flushOutbox, pullRecord, queueRecordWrite, subscribeRemoteChanges } from '../../lib/sync';
import { listQueuedMutations } from '../../store/idb';
import { nutritionKey } from './storage';
import { useAuth } from '../../store/AuthContext';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { domainEvents } from '../../events/domainEvents';
import type {
  BodyMeasurement,
  FastingSession,
  FoodItem,
  FoodLog,
  GroceryItem,
  MealPlanEntry,
  MealSlot,
  NutritionGoals,
  PantryItem,
  Recipe,
} from '../../types/nutrition';
import { toLocalDateKey } from '../../utils/dates';
import { scaleFoodItem, summarizeDailyNutrition, type DailyNutritionSummary } from './nutritionEngine';

import { addFastingSession, applyFastingEdit, createFastingSession, isOpenFast, type FastingDraft } from './fastingSchedule';

interface NutritionState {
  foodLogs: FoodLog[];
  customFoods: FoodItem[];
  recipes: Recipe[];
  mealPlans: MealPlanEntry[];
  pantryItems: PantryItem[];
  groceryItems: GroceryItem[];
  fastingSessions: FastingSession[];
  bodyMeasurements: BodyMeasurement[];
  goals: NutritionGoals;
}

const DEFAULT_GOALS: NutritionGoals = {
  calorieGoal: 2000,
  proteinGoalG: 100,
  carbsGoalG: 225,
  fatGoalG: 65,
  fiberGoalG: 28,
};



function loadInitialState(key: string): NutritionState {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NutritionState>;
      return {
        foodLogs: parsed.foodLogs ?? [],
        customFoods: parsed.customFoods ?? [],
        recipes: parsed.recipes ?? [],
        mealPlans: parsed.mealPlans ?? [],
        pantryItems: parsed.pantryItems ?? [],
        groceryItems: parsed.groceryItems ?? [],
        fastingSessions: parsed.fastingSessions ?? [],
        bodyMeasurements: parsed.bodyMeasurements ?? [],
        goals: { ...DEFAULT_GOALS, ...(parsed.goals ?? {}) },
      };
    }
  } catch {
    throw new Error("Nutrition data unavailable");
  }
  return emptyState();
}

function emptyState(): NutritionState {
  return {
    foodLogs: [],
    customFoods: [],
    recipes: [],
    mealPlans: [],
    pantryItems: [],
    groceryItems: [],
    fastingSessions: [],
    bodyMeasurements: [],
    goals: DEFAULT_GOALS,
  };
}

interface NutritionContextValue extends NutritionState {
  todaySummary: DailyNutritionSummary;
  activeFasting: FastingSession | null;
  logFoodFromItem: (item: FoodItem, quantity: number, mealSlot: MealSlot, date?: string) => void;
  addCustomFoodLog: (log: Omit<FoodLog, 'id' | 'loggedAt'>) => void;
  deleteFoodLog: (id: string) => void;
  addCustomFood: (item: Omit<FoodItem, 'id' | 'isCustom'>) => void;
  updateFood: (item: FoodItem) => void;
  removeItem: (list: 'customFoods' | 'pantryItems' | 'groceryItems' | 'recipes' | 'mealPlans', id: string) => void;
  addRecipe: (recipe: Omit<Recipe, 'id'>) => void;
  toggleRecipeFavorite: (id: string) => void;
  addMealPlan: (entry: Omit<MealPlanEntry, 'id'>) => void;
  consumePlan: (plan: MealPlanEntry, recipe: Recipe) => void;
  addPantryItem: (item: Omit<PantryItem, 'id'>) => void;
  addGroceryItem: (item: Omit<GroceryItem, 'id'>) => void;
  toggleGroceryItem: (id: string) => void;
  startFasting: (protocol: string, targetHours: number, startedAt?: string, notes?: string) => void;
  updateFasting: (id: string, draft: FastingDraft) => void;
  deleteFasting: (id: string) => void;
  pauseFasting: () => void;
  resumeFasting: () => void;
  endFasting: (completed: boolean) => void;
  addBodyMeasurement: (m: Omit<BodyMeasurement, 'id'>) => void;
  updateGoals: (goals: Partial<NutritionGoals>) => void;
}

const NutritionContext = createContext<NutritionContextValue | null>(null);

export const NutritionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { accountScope } = useAuth();
  const storageKey = nutritionKey(accountScope);
  return <ScopedNutrition key={storageKey} storageKey={storageKey}>{children}</ScopedNutrition>;
};

function ScopedNutrition({ storageKey, children }: { storageKey: string; children: React.ReactNode }) {
  const [initial] = useState(() => {
    try { return { state: loadInitialState(storageKey), blocked: false }; }
    catch { return { state: emptyState(), blocked: true }; }
  });
  const [state, setState] = useState(initial.state);
  const { accountScope, configured } = useAuth();
  const remoteKey = 'dearlife:nutrition:v1';
  const previous = React.useRef(state);
  const revision = React.useRef(0);
  const [syncError, setSyncError] = useState(false);

  useEffect(() => {
    if (!configured || initial.blocked || accountScope === 'local-preview') return;
    let active = true;
    let request = 0;
    const refresh = async () => {
      if (!active || !navigator.onLine || document.visibilityState === 'hidden') return;
      const id = ++request;
      const before = revision.current;
      if (!(await flushOutbox(accountScope))) return;
      if (!active || id !== request || revision.current !== before) return;
      const result = await pullRecord<NutritionState>(accountScope, remoteKey);
      const pending = await listQueuedMutations(accountScope);
      if (!active || id !== request || revision.current !== before || pending.some(m => m.recordKey === remoteKey)) return;
      setSyncError(Boolean(result.error && navigator.onLine));
      const data = result.payload;
      if (!data || !result.fromCloud) return;
      const valid = Object.keys(emptyState()).every(key =>
        key === 'goals' ? Number.isFinite(data.goals?.calorieGoal) : Array.isArray(data[key as keyof NutritionState]));
      if (!valid) { setSyncError(true); return; }
      previous.current = data;
      setState(data);
    };
    void refresh();
    const unsubscribe = subscribeRemoteChanges(accountScope, key => {
      if (key === remoteKey) void refresh();
    });
    window.addEventListener('online', refresh);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    const interval = window.setInterval(refresh, 30000);
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('online', refresh);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      window.clearInterval(interval);
    };
  }, [accountScope, configured, initial.blocked]);

  useEffect(() => {
    if (previous.current === state || initial.blocked) return;
    previous.current = state;
    revision.current++;
    if (configured && accountScope !== 'local-preview') {
      void queueRecordWrite(accountScope, remoteKey, state).catch(() => setSyncError(true));
    }
  }, [accountScope, configured, initial.blocked, state]);

  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    try {
      if (initial.blocked) return;
      localStorage.setItem(storageKey, JSON.stringify(state));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }, [state, storageKey, initial.blocked]);

  const todayKey = toLocalDateKey(new Date());

  const todaySummary = useMemo(() => {
    const todayLogs = state.foodLogs.filter((l) => l.loggedDate === todayKey);
    return summarizeDailyNutrition(todayLogs);
  }, [state.foodLogs, todayKey]);

  const activeFasting = useMemo(
    () => state.fastingSessions.find((s) => s.status === 'active' || s.status === 'paused') ?? null,
    [state.fastingSessions],
  );

  const logFoodFromItem = useCallback(
    (item: FoodItem, quantity: number, mealSlot: MealSlot, date = todayKey) => {
      const scaled = scaleFoodItem(item, quantity);
      const newLog: FoodLog = {
        ...scaled,
        id: crypto.randomUUID(),
        loggedDate: date,
        mealSlot,
        loggedAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, foodLogs: [newLog, ...prev.foodLogs] }));
      domainEvents.emit('food.logged', { log: newLog }, 'nutrition');
    },
    [todayKey],
  );

  const addCustomFoodLog = useCallback((log: Omit<FoodLog, 'id' | 'loggedAt'>) => {
    const newLog: FoodLog = {
      ...log,
      id: crypto.randomUUID(),
      loggedAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, foodLogs: [newLog, ...prev.foodLogs] }));
    domainEvents.emit('food.logged', { log: newLog }, 'nutrition');
  }, []);

  const deleteFoodLog = useCallback((id: string) => {
    setState((prev) => ({ ...prev, foodLogs: prev.foodLogs.filter((l) => l.id !== id),
      mealPlans: prev.mealPlans.map(row => 'plan-' + row.id === id ? { ...row, isConsumed: false } : row) }));
    domainEvents.emit('food.deleted', { id }, 'nutrition');
  }, []);

  const addCustomFood = useCallback((item: Omit<FoodItem, 'id' | 'isCustom'>) => {
    const newFood: FoodItem = { ...item, id: `custom-${crypto.randomUUID()}`, isCustom: true };
    setState((prev) => ({ ...prev, customFoods: [newFood, ...prev.customFoods] }));
  }, []);

  const addRecipe = useCallback((recipe: Omit<Recipe, 'id'>) => {
    setState((prev) => ({ ...prev, recipes: [{ ...recipe, id: crypto.randomUUID() }, ...prev.recipes] }));
  }, []);

  const toggleRecipeFavorite = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      recipes: prev.recipes.map((r) => (r.id === id ? { ...r, isFavorite: !r.isFavorite } : r)),
    }));
  }, []);

  const addMealPlan = useCallback((entry: Omit<MealPlanEntry, 'id'>) => {
    setState((prev) => ({ ...prev, mealPlans: [{ ...entry, id: crypto.randomUUID() }, ...prev.mealPlans] }));
  }, []);

  const addPantryItem = useCallback((item: Omit<PantryItem, 'id'>) => {
    setState((prev) => ({ ...prev, pantryItems: [{ ...item, id: crypto.randomUUID() }, ...prev.pantryItems] }));
  }, []);

  const addGroceryItem = useCallback((item: Omit<GroceryItem, 'id'>) => {
    setState((prev) => ({ ...prev, groceryItems: [{ ...item, id: crypto.randomUUID() }, ...prev.groceryItems] }));
  }, []);

  const toggleGroceryItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      groceryItems: prev.groceryItems.map((g) => (g.id === id ? { ...g, isChecked: !g.isChecked } : g)),
    }));
  }, []);

  const startFasting = useCallback((_protocol: string, targetHours: number, startedAt = new Date().toISOString(), notes?: string) => {
    const session = createFastingSession(crypto.randomUUID(), { targetHours, startedAt, notes });
    if (!session) return;
    setState(prev => {
      const fastingSessions = addFastingSession(prev.fastingSessions, session);
      return fastingSessions === prev.fastingSessions ? prev : { ...prev, fastingSessions };
    });
  }, []);

  const updateFasting = useCallback((id: string, draft: FastingDraft) => {
    setState(prev => {
      const current = prev.fastingSessions.find(s => s.id === id);
      if (!current) return prev;
      const updated = applyFastingEdit(current, draft);
      if (!updated) return prev;
      return { ...prev, fastingSessions: prev.fastingSessions.map(s => s.id === id ? updated : s) };
    });
  }, []);

  const deleteFasting = useCallback((id: string) => {
    setState(prev => ({ ...prev, fastingSessions: prev.fastingSessions.filter(s => s.id !== id || isOpenFast(s)) }));
  }, []);

  const pauseFasting = useCallback(() => {
    if (!activeFasting) return;
    const pausedAt = new Date().toISOString();
    setState(prev => ({
      ...prev,
      fastingSessions: prev.fastingSessions.map(s =>
        s.id === activeFasting.id && s.status === 'active' ? { ...s, status: 'paused', pausedAt } : s,
      ),
    }));
  }, [activeFasting]);

  const resumeFasting = useCallback(() => {
    if (!activeFasting) return;
    setState((prev) => ({
      ...prev,
      fastingSessions: prev.fastingSessions.map((s) => {
        if (s.id !== activeFasting.id || s.status !== 'paused' || !s.pausedAt) return s;
        const pausedDuration = Math.max(0, Date.now() - Date.parse(s.pausedAt));
        return {
          ...s,
          status: 'active',
          pausedAt: null,
          accumulatedPausedMs: s.accumulatedPausedMs + pausedDuration,
        };
      }),
    }));
  }, [activeFasting]);

  const endFasting = useCallback((completed: boolean) => {
    if (!activeFasting) return;
    const endedAt = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      fastingSessions: prev.fastingSessions.map((s) =>
        s.id === activeFasting.id && isOpenFast(s)
          ? { ...s, status: completed ? 'completed' : 'cancelled', endedAt }
          : s,
      ),
    }));
    if (completed) {
      domainEvents.emit('fasting.completed', { completedAt: endedAt }, 'nutrition');
    }
  }, [activeFasting]);

  const addBodyMeasurement = useCallback((m: Omit<BodyMeasurement, 'id'>) => {
    setState((prev) => ({
      ...prev,
      bodyMeasurements: [{ ...m, id: crypto.randomUUID() }, ...prev.bodyMeasurements],
    }));
  }, []);

  const updateGoals = useCallback((goals: Partial<NutritionGoals>) => {
    setState((prev) => ({ ...prev, goals: { ...prev.goals, ...goals } }));
    domainEvents.emit('goal.updated', { domain: 'nutrition' }, 'nutrition');
  }, []);

  const value: NutritionContextValue = {
    ...state,
    consumePlan: (plan, recipe) => {
      const log: FoodLog = {
        id: 'plan-' + plan.id, loggedDate: plan.planDate, loggedAt: new Date().toISOString(),
        mealSlot: plan.mealSlot, foodName: recipe.name, sourceType: 'database',
        quantity: 1, unit: 'serving', calories: recipe.caloriesPerServing,
        proteinG: recipe.proteinPerServing, carbsG: recipe.carbsPerServing, fatG: recipe.fatPerServing,
        fiberG: null, sugarG: null, sodiumMg: null,
      };
      setState(prev => prev.foodLogs.some(entry => entry.id === log.id) ? prev : {
        ...prev, foodLogs: [log, ...prev.foodLogs],
        mealPlans: prev.mealPlans.map(row => row.id === plan.id ? { ...row, isConsumed: true } : row),
      });
      domainEvents.emit('food.logged', { log }, 'nutrition');
    },
    updateFood: item => setState(prev => ({ ...prev, customFoods: prev.customFoods.map(f => f.id === item.id ? item : f) })),
    removeItem: (list, id) => setState(prev => ({ ...prev, [list]: prev[list].filter(row => row.id !== id) })),
    todaySummary,
    activeFasting,
    logFoodFromItem,
    addCustomFoodLog,
    deleteFoodLog,
    addCustomFood,
    addRecipe,
    toggleRecipeFavorite,
    addMealPlan,
    addPantryItem,
    addGroceryItem,
    toggleGroceryItem,
    startFasting,
    updateFasting,
    deleteFasting,
    pauseFasting,
    resumeFasting,
    endFasting,
    addBodyMeasurement,
    updateGoals,
  };

  return <NutritionContext.Provider value={value}>
    {syncError && <p role="alert">Nourishment could not refresh cloud data. Check your connection before editing.</p>}
    {(initial.blocked || saveError) && <p role="alert" className="sticky top-0 z-50 bg-amber-100 p-3">
      Nourishment cannot save changes on this device. Check browser storage before leaving this page.
    </p>}
    {children}
  </NutritionContext.Provider>;
};

export function useNutrition(): NutritionContextValue {
  const ctx = useContext(NutritionContext);
  if (!ctx) throw new Error('useNutrition must be used inside NutritionProvider');
  return ctx;
}
