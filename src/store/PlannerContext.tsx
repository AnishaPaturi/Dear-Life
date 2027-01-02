import { domainEvents } from '../events/domainEvents';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveFocusTimer,
  Book,
  CalendarEvent,
  DashboardWidgetConfig,
  FinanceBudget,
  FinanceSavingsGoal,
  FinanceSettings,
  FinanceTransaction,
  FitnessPlanDay,
  FitnessSettings,
  FocusMode,
  Goal,
  Habit,
  JournalDraft,
  JournalEntry,
  LifeCategory,
  MoodRecord,
  PlannerSettings,
  PlannerState,
  PersonalLifeState,
  SanctuaryState,
  SleepRecord,
  Task,
  VisionItem,
  WorkoutSession,
  WorldCustomizationState,
} from '../types/planner';
import {
  createInitialConnection,
  createInitialIntegrationState,
} from '../lib/integrations/registry';
import { disconnectProviderInState } from '../lib/integrations/processor';
import type {
  IntegrationConnection,
  IntegrationProviderId,
  IntegrationSyncLog,
  PermissionMap,
} from '../lib/integrations/types';
import { ACHIEVEMENTS, evaluateNewAchievements } from '../utils/achievements';
import { computeSleepDurationMinutes, toLocalDateKey, uid } from '../utils/dates';
import { sendLocalNotification } from '../utils/notifications';
import { createEmptyState } from './defaults';
import { approveWeeklyPlan, normalizePlanDay, upsertPlanDay } from '../lib/fitnessPlan';
import { normalizeWorldCustomization } from '../lib/world';
import { useAuth } from './AuthContext';
import {
  clearAccountLocalData,
  listQueuedMutations,
  loadPlannerState,
  savePlannerState,
} from './idb';
import {
  flushOutbox,
  getSyncSnapshot,
  listRemoteRecordKeys,
  pullRecord,
  queueRecordWrite,
  REDESIGN_RECORD_KEY,
  subscribeRemoteChanges,
  subscribeSyncStatus,
  syncProfileToCloud,
  type SyncSnapshot,
} from '../lib/sync';

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'default' | 'accent' | 'success';
  undoAction?: () => void;
}

interface PlannerContextValue {
  state: PlannerState;
  ready: boolean;
  isOnline: boolean;
  syncSnapshot: SyncSnapshot;
  remoteRecordCount: number;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  // Habits
  toggleHabit: (habitId: string, dateKey?: string) => void;
  incrementHabit: (habitId: string, delta: number, dateKey?: string) => void;
  saveHabit: (habit: Omit<Habit, 'id' | 'createdAt' | 'archived'> & { id?: string; archived?: boolean }) => void;
  deleteHabit: (habitId: string) => void;
  archiveHabit: (habitId: string) => void;
  // Water
  addWater: (amountMl: number, dateKey?: string) => void;
  undoLastWater: (dateKey?: string) => void;
  removeWaterEntry: (entryId: string, dateKey?: string) => void;
  // Sleep
  saveSleep: (record: Omit<SleepRecord, 'durationMinutes' | 'updatedAt'>) => void;
  deleteSleep: (dateKey: string) => void;
  // Books
  saveBook: (book: Omit<Book, 'id'> & { id?: string }) => void;
  deleteBook: (bookId: string) => void;
  // Focus
  startFocus: (mode: FocusMode, durationMinutes: number, category: string) => void;
  pauseFocus: () => void;
  resumeFocus: () => void;
  cancelFocus: () => void;
  completeFocus: (elapsedMsOverride?: number) => void;
  getTimerElapsedMs: (timer: ActiveFocusTimer | null, now?: number) => number;
  // Mood
  saveMood: (record: Omit<MoodRecord, 'updatedAt'>) => void;
  // Journal
  saveJournalEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => JournalEntry;
  deleteJournalEntry: (entryId: string) => void;
  saveJournalDraft: (draft: Omit<JournalDraft, 'updatedAt'>) => void;
  clearJournalDraft: (key: string) => void;
  // Tasks
  saveTask: (task: Omit<Task, 'id' | 'order' | 'archived'> & { id?: string; order?: number; archived?: boolean }) => void;
  toggleTask: (taskId: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  reorderTask: (taskId: string, direction: 'up' | 'down') => void;
  archiveTask: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  // Events
  saveEvent: (event: Omit<CalendarEvent, 'id'> & { id?: string }) => void;
  deleteEvent: (eventId: string) => void;
  // Goals
  saveGoal: (goal: Omit<Goal, 'id' | 'createdAt' | 'archived'> & { id?: string; archived?: boolean }) => void;
  toggleGoalMilestone: (goalId: string, milestoneId: string) => void;
  deleteGoal: (goalId: string) => void;
  archiveGoal: (goalId: string) => void;
  // Vision board
  saveVisionItem: (item: Omit<VisionItem, 'id' | 'order'> & { id?: string; order?: number }) => void;
  deleteVisionItem: (id: string) => void;
  reorderVisionItem: (id: string, direction: 'up' | 'down') => void;
  // Life balance
  updateLifeCategory: (category: LifeCategory) => void;
  addLifeCategory: (name: string, color: string, goal: string) => void;
  deleteLifeCategory: (id: string) => void;
  saveLifeSnapshot: () => void;
  // Fitness
  persistedWorkoutIds: ReadonlySet<string>;
  saveWorkout: (workout: Omit<WorkoutSession, 'id' | 'createdAt'> & { id?: string }, completionId?: string) => void;
  deleteWorkout: (workoutId: string) => void;
  addSteps: (delta: number, dateKey?: string) => void;
  setSteps: (steps: number, dateKey?: string) => void;
  saveFitnessPlanDay: (day: FitnessPlanDay) => void;
  applyFitnessPlan: (expected: FitnessPlanDay[], proposed: FitnessPlanDay[]) => void;
  updateFitnessSettings: (partial: Partial<FitnessSettings>) => void;
  // Finance
  saveTransaction: (tx: Omit<FinanceTransaction, 'id' | 'createdAt'> & { id?: string }) => void;
  deleteTransaction: (txId: string) => void;
  saveBudget: (budget: Omit<FinanceBudget, 'id'> & { id?: string }) => void;
  deleteBudget: (budgetId: string) => void;
  saveSavingsGoal: (goal: Omit<FinanceSavingsGoal, 'id'> & { id?: string }) => void;
  contributeSavingsGoal: (goalId: string, delta: number) => void;
  deleteSavingsGoal: (goalId: string) => void;
  updateFinanceSettings: (partial: Partial<FinanceSettings>) => void;
  // Connected Apps & Integrations
  updateIntegrationPermissions: (providerId: IntegrationProviderId, patch: Partial<PermissionMap>) => void;
  updateIntegrationPrefs: (
    providerId: IntegrationProviderId,
    patch: Partial<Pick<IntegrationConnection, 'calendarLayerEnabled' | 'includeAudiobooksInBookGoals'>>,
  ) => void;
  addIntegrationSyncLog: (entry: Omit<IntegrationSyncLog, 'id' | 'createdAt'>) => void;
  disconnectIntegration: (
    providerId: IntegrationProviderId,
    options: { removeImportedData: boolean; removePrivateJournalOnly?: boolean },
  ) => void;
  removeImportedJournalEntry: (entryId: string) => void;
  // Dashboard & settings
  updateDashboardLayout: (layout: DashboardWidgetConfig[]) => void;
  updateSettings: (partial: Partial<PlannerSettings>) => void;
  updateSanctuaryState: (partial: Partial<SanctuaryState>) => void;
  updatePersonalLifeState: (partial: Partial<PersonalLifeState>) => void;
  updateWorldState: (
    next: WorldCustomizationState | ((current: WorldCustomizationState) => WorldCustomizationState),
  ) => void;
  flushPendingSync: () => void;
  syncNow: () => Promise<boolean>;
  exportData: () => string;
  importData: (json: string) => boolean;
  resetAllData: () => Promise<void>;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

const THEME_HINT_KEY = 'dear-life-theme';

export function mergeWithDefaults(loaded: Partial<PlannerState>): PlannerState {
  const fallback = createEmptyState();
  const baseLayout = loaded.dashboardLayout?.length ? loaded.dashboardLayout : fallback.dashboardLayout;
  const hasFitnessWidget = baseLayout.some((w) => w.id === 'fitness');
  const hasReadingWidget = baseLayout.some((w) => w.id === 'reading');
  const hasFinanceWidget = baseLayout.some((w) => w.id === 'finance');
  let mergedLayout = hasFitnessWidget
    ? baseLayout
    : [
        ...baseLayout.slice(0, 4),
        { id: 'fitness' as const, label: 'Fitness & movement', visible: true },
        ...baseLayout.slice(4),
      ];
  if (!hasReadingWidget) {
    mergedLayout = [
      ...mergedLayout.slice(0, 5),
      { id: 'reading' as const, label: 'Reading & library', visible: true },
      ...mergedLayout.slice(5),
    ];
  }
  if (!hasFinanceWidget) {
    mergedLayout = [
      ...mergedLayout.slice(0, 6),
      { id: 'finance' as const, label: 'Finance & budgets', visible: true },
      ...mergedLayout.slice(6),
    ];
  }
  const baseInt = createInitialIntegrationState();
  return {
    ...fallback,
    ...loaded,
    settings: {
      ...fallback.settings,
      ...loaded.settings,
      reminders: {
        ...fallback.settings.reminders,
        ...loaded.settings?.reminders,
      },
    },
    workouts: loaded.workouts ?? fallback.workouts,
    stepLogs: loaded.stepLogs ?? fallback.stepLogs,
    fitnessPlan: loaded.fitnessPlan ?? fallback.fitnessPlan,
    fitnessSettings: {
      ...fallback.fitnessSettings!,
      ...loaded.fitnessSettings,
    },
    financeTransactions: loaded.financeTransactions ?? fallback.financeTransactions,
    financeBudgets: loaded.financeBudgets ?? fallback.financeBudgets,
    financeSavingsGoals: loaded.financeSavingsGoals ?? fallback.financeSavingsGoals,
    financeSettings: {
      ...fallback.financeSettings!,
      ...loaded.financeSettings,
    },
    habitCompletionSources: loaded.habitCompletionSources ?? {},
    integrationState: {
      ...baseInt,
      ...loaded.integrationState,
      connections: {
        ...baseInt.connections,
        ...(loaded.integrationState?.connections ?? {}),
      },
    },
    dashboardLayout: mergedLayout,
    journalDrafts: loaded.journalDrafts ?? {},
    sanctuaryState: {
      ...fallback.sanctuaryState!,
      ...loaded.sanctuaryState,
      devotionalDates: loaded.sanctuaryState?.devotionalDates ?? [],
      medication: loaded.sanctuaryState?.medication ?? [],
    },
    personalLifeState: {
      ...fallback.personalLifeState!,
      ...loaded.personalLifeState,
      amDates: loaded.personalLifeState?.amDates ?? [],
      pmDates: loaded.personalLifeState?.pmDates ?? [],
      bucket: loaded.personalLifeState?.bucket ?? [],
      memories: loaded.personalLifeState?.memories ?? [],
    },
    worldState: normalizeWorldCustomization(loaded.worldState),
    pendingSync: loaded.pendingSync ?? [],
  };
}

export const PlannerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { accountScope, user, configured } = useAuth();
  const [state, setState] = useState<PlannerState>(() => createEmptyState());
  const [ready, setReady] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncSnapshot, setSyncSnapshot] = useState<SyncSnapshot>(() => getSyncSnapshot());
  const [remoteRecordCount, setRemoteRecordCount] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isOnlineRef = useRef(isOnline);
  const dirtyRef = useRef(false);
  const skipNextCloudSyncRef = useRef(false);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    isOnlineRef.current = isOnline;
  }, [isOnline]);

  // Subscribe to real sync engine status
  useEffect(() => {
    return subscribeSyncStatus((snap) => {
      setSyncSnapshot(snap);
    });
  }, []);

  // Apply Day / Night theme to <html> root cleanly
  useEffect(() => {
    const theme = state.settings.theme === 'night' ? 'night' : 'day';
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_HINT_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [state.settings.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, toast.undoAction ? 5500 : 3400);
  }, []);

  // Load account-scoped IndexedDB state, then pull latest cloud snapshot safely
  useEffect(() => {
    let active = true;
    setReady(false);
    dirtyRef.current = false;
    skipNextCloudSyncRef.current = true;

    (async () => {
      const local = await loadPlannerState(accountScope);
      if (!active) return;

      let baseState = local && local.habits && local.settings ? mergeWithDefaults(local) : createEmptyState();
      setState(baseState);

      if (configured && user) {
        // Flush any queued offline mutations before pulling remote state
        const queued = await listQueuedMutations(accountScope);
        if (queued.length > 0 && navigator.onLine) {
          await flushOutbox(accountScope);
        }

        const pulled = await pullRecord<PlannerState>(accountScope, REDESIGN_RECORD_KEY);
        if (!active) return;
        if (pulled.payload && pulled.payload.habits && pulled.payload.settings && (pulled.fromCloud || (await listQueuedMutations(accountScope)).some(m => m.recordKey === REDESIGN_RECORD_KEY))) {
          if (!active) return;
          skipNextCloudSyncRef.current = true;
          baseState = mergeWithDefaults(pulled.payload);
          setState(baseState);
          await savePlannerState(baseState, accountScope);
        } else if (pulled.error && navigator.onLine) {
          pushToast({ message: `Cloud sync unavailable: ${pulled.error}` });
        }

        const keys = await listRemoteRecordKeys(user.id);
        if (active) setRemoteRecordCount(keys.length);
      } else if (active) {
        setRemoteRecordCount(0);
      }

      if (active) setReady(true);
    })();

    return () => {
      active = false;
    };
  }, [accountScope, configured, user, pushToast]);

  // Recover missed realtime updates after backgrounding or reconnecting.
  const refreshCloudState = useCallback(async (isActive: () => boolean = () => true): Promise<boolean> => {
    if (!configured || !user || !navigator.onLine || !isActive() || dirtyRef.current) return false;
    const before = stateRef.current;
    if ((await listQueuedMutations(accountScope)).some(m => m.recordKey === REDESIGN_RECORD_KEY)) return false;
    const pulled = await pullRecord<PlannerState>(accountScope, REDESIGN_RECORD_KEY);
    if (!isActive() || dirtyRef.current || stateRef.current !== before) return false;
    if ((await listQueuedMutations(accountScope)).some(m => m.recordKey === REDESIGN_RECORD_KEY)) return false;
    if (!isActive() || dirtyRef.current || stateRef.current !== before) return false;
    if (pulled.error) return false;
    if (pulled.fromCloud && pulled.payload && Array.isArray(pulled.payload.habits) && pulled.payload.settings) {
      const merged = mergeWithDefaults(pulled.payload);
      if (JSON.stringify(merged) !== JSON.stringify(before)) {
        skipNextCloudSyncRef.current = true;
        setState(merged);
        await savePlannerState(merged, accountScope);
      }
    }
    return true;
  }, [configured, user, accountScope]);

  useEffect(() => {
    if (!ready || !configured || !user) return;
    let active = true;
    let running = false;
    const refresh = async () => {
      if (!active || running || document.visibilityState === 'hidden' || !navigator.onLine || dirtyRef.current) return;
      running = true;
      try {
        if (await flushOutbox(accountScope)) await refreshCloudState(() => active);
      } catch {
        // Preserve local data; retry on next foreground or reconnect.
      } finally {
        running = false;
      }
    };
    const trigger = () => { void refresh(); };
    document.addEventListener('visibilitychange', trigger);
    window.addEventListener('focus', trigger);
    window.addEventListener('online', trigger);
    const interval = window.setInterval(trigger, 30000);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', trigger);
      window.removeEventListener('focus', trigger);
      window.removeEventListener('online', trigger);
      window.clearInterval(interval);
    };
  }, [ready, configured, user, accountScope, refreshCloudState]);

  // Real-time cross-device updates from Supabase Realtime
  useEffect(() => {
    if (!configured || !user) return;
    let active = true;
    const unsubscribe = subscribeRemoteChanges(user.id, async (recordKey, payload) => {
      if (recordKey !== REDESIGN_RECORD_KEY) return;
      const incoming = payload as Partial<PlannerState>;
      if (!incoming || !Array.isArray(incoming.habits) || !incoming.settings) return;
      // Avoid echoing or clobbering while user has pending local edits in flight
      const queued = await listQueuedMutations(user.id);
      if (!active || dirtyRef.current || queued.some(m => m.recordKey === recordKey)) return;
      skipNextCloudSyncRef.current = true;
      const merged = mergeWithDefaults(incoming);
      setState(merged);
      void savePlannerState(merged, user.id);
    });
    return () => { active = false; unsubscribe(); };
  }, [configured, user]);

  // Online / offline listeners & real outbox flush
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      if (configured && user) {
        void flushOutbox(accountScope).then((ok) => {
          if (ok) {
            pushToast({ message: 'Back online. Changes synced to your account.', tone: 'success' });
          } else {
            pushToast({ message: 'Back online. Some changes are still waiting to sync.' });
          }
        });
      } else {
        pushToast({ message: 'Back online. Changes remain stored locally on this device.' });
      }
    };
    const onOffline = () => {
      setIsOnline(false);
      pushToast({ message: 'You are offline. Changes are saved safely on this device.', tone: 'default' });
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [accountScope, configured, user, pushToast]);

  const pendingWorkoutEvents = useRef(new Map<string, Set<string>>());
  const [persistedWorkouts, setPersistedWorkouts] = useState<{ scope: string; ids: ReadonlySet<string> }>({ scope: '', ids: new Set() });
  const persistedWorkoutIds = useMemo(() => persistedWorkouts.scope === accountScope ? persistedWorkouts.ids : new Set<string>(), [persistedWorkouts, accountScope]);
  // Confirm only committed local snapshots, not in-memory mutations.
  useEffect(() => {
    if (!ready) return;
    let active = true;
    const persist = async () => {
      const needsQueue = configured && user && dirtyRef.current;
      if (!needsQueue) return savePlannerState(state, accountScope);
      try {
        await queueRecordWrite(accountScope, REDESIGN_RECORD_KEY, state, 'upsert', state);
        if (active && stateRef.current === state) dirtyRef.current = false;
        if (active) void syncProfileToCloud(user.id, state);
        return true;
      } catch (error) {
        console.error('Planner outbox persistence failed', error);
        if (active) pushToast({ message: 'Changes could not be queued for cloud sync. Keep this app open and retry synchronization.' });
        return false;
      }
    };
    void persist().then(ok => {
      if (active && ok) {
        const workouts = state.workouts ?? [];
        setPersistedWorkouts({ scope: accountScope, ids: new Set(workouts.map(w => w.id)) });
        const pending = pendingWorkoutEvents.current.get(accountScope);
        for (const workout of workouts) {
          if (!pending?.delete(workout.id)) continue;
          try {
            domainEvents.emit('workout.completed', { workoutId: workout.id, date: workout.date, durationMinutes: workout.durationMinutes, workoutType: workout.type }, 'fitness');
          } catch (error) { console.warn('Workout completion listener failed', error); }
        }
      }
    });
    return () => { active = false; };
  }, [state, ready, accountScope, configured, user, pushToast]);

  // Flush local state immediately on tab close/background
  useEffect(() => {
    if (!ready) return;
    const flush = () => {
      void savePlannerState(stateRef.current, accountScope);
      if (dirtyRef.current && configured && user) {
        dirtyRef.current = false;
        void queueRecordWrite(accountScope, REDESIGN_RECORD_KEY, stateRef.current, 'upsert', stateRef.current).catch(error => {
          dirtyRef.current = true;
          console.error('Planner outbox persistence failed', error);
          pushToast({ message: 'Changes could not be queued for cloud sync. Keep this app open and retry synchronization.' });
        });
      }
    };
    window.addEventListener('dearlife:before-signout', flush);
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('dearlife:before-signout', flush);
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
    };
  }, [ready, accountScope, configured, user, pushToast]);

  const mutate = useCallback(
    (
      updater: (prev: PlannerState) => PlannerState,
      _meta?: { entity: string; action: 'save' | 'delete'; summary: string },
    ) => {
      dirtyRef.current = true;
      setState((prev) => {
        let next = updater(prev);

        // Idempotent achievement detection
        const newly = evaluateNewAchievements(next);
        if (newly.length > 0) {
          const unlocked = { ...next.achievementsUnlocked };
          const nowIso = new Date().toISOString();
          for (const id of newly) {
            unlocked[id] = nowIso;
          }
          next = { ...next, achievementsUnlocked: unlocked };
          const firstDef = ACHIEVEMENTS.find((a) => a.id === newly[0]);
          if (firstDef) {
            window.setTimeout(() => {
              pushToast({
                message: `Achievement unlocked: ${firstDef.title}`,
                tone: 'accent',
              });
            }, 80);
          }
        }
        return next;
      });
    },
    [pushToast],
  );

  // HABITS
  const toggleHabit = useCallback(
    (habitId: string, dateKey = toLocalDateKey()) => {
      const targetHabit = state.habits.find((h) => h.id === habitId);
      if (!targetHabit || targetHabit.fitnessRule) return;
      const prevCount = state.habitLogs[dateKey]?.[habitId] ?? 0;
      const nextCount = prevCount >= targetHabit.targetCount ? 0 : targetHabit.targetCount;
      mutate(
        (prev) => {
          const nextSources = { ...(prev.habitCompletionSources ?? {}) };
          const daySrc = { ...(nextSources[dateKey] ?? {}) };
          if (nextCount > 0) {
            daySrc[habitId] = { source: 'manual' };
          } else {
            delete daySrc[habitId];
          }
          nextSources[dateKey] = daySrc;
          return {
            ...prev,
            habitLogs: {
              ...prev.habitLogs,
              [dateKey]: {
                ...(prev.habitLogs[dateKey] ?? {}),
                [habitId]: nextCount,
              },
            },
            habitCompletionSources: nextSources,
          };
        },
        { entity: 'habit', action: 'save', summary: targetHabit.name },
      );
      if (nextCount === 0 && prevCount > 0) {
        pushToast({
          message: `Unchecked "${targetHabit.name}"`,
          undoAction: () => {
            mutate((prev) => ({
              ...prev,
              habitLogs: {
                ...prev.habitLogs,
                [dateKey]: { ...(prev.habitLogs[dateKey] ?? {}), [habitId]: prevCount },
              },
            }));
          },
        });
      }
    },
    [state.habits, state.habitLogs, mutate, pushToast],
  );

  const incrementHabit = useCallback(
    (habitId: string, delta: number, dateKey = toLocalDateKey()) => {
      mutate(
        (prev) => {
          const habit = prev.habits.find((h) => h.id === habitId);
          if (!habit || habit.fitnessRule) return prev;
          const cur = prev.habitLogs[dateKey]?.[habitId] ?? 0;
          const next = Math.max(0, Math.min(habit.targetCount + 5, cur + delta));
          return {
            ...prev,
            habitLogs: {
              ...prev.habitLogs,
              [dateKey]: { ...(prev.habitLogs[dateKey] ?? {}), [habitId]: next },
            },
          };
        },
        { entity: 'habit', action: 'save', summary: 'Updated habit progress' },
      );
    },
    [mutate],
  );

  const saveHabit = useCallback(
    (habit: Omit<Habit, 'id' | 'createdAt' | 'archived'> & { id?: string; archived?: boolean }) => {
      mutate(
        (prev) => {
          if (habit.id) {
            return {
              ...prev,
              habits: prev.habits.map((h) => (h.id === habit.id ? { ...h, ...habit } : h)),
            };
          }
          const created: Habit = {
            ...habit,
            id: uid('hab'),
            archived: false,
            createdAt: toLocalDateKey(),
          };
          return { ...prev, habits: [...prev.habits, created] };
        },
        { entity: 'habit', action: 'save', summary: habit.name },
      );
      pushToast({ message: habit.id ? 'Habit updated' : 'Habit added to your garden', tone: 'success' });
    },
    [mutate, pushToast],
  );

  const archiveHabit = useCallback(
    (habitId: string) => {
      mutate(
        (prev) => ({
          ...prev,
          habits: prev.habits.map((h) => (h.id === habitId ? { ...h, archived: !h.archived } : h)),
        }),
        { entity: 'habit', action: 'save', summary: 'Archived habit' },
      );
    },
    [mutate],
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      const removed = state.habits.find((h) => h.id === habitId);
      mutate(
        (prev) => ({
          ...prev,
          habits: prev.habits.filter((h) => h.id !== habitId),
        }),
        { entity: 'habit', action: 'delete', summary: removed?.name ?? 'Habit' },
      );
      if (removed) {
        pushToast({
          message: `Deleted "${removed.name}"`,
          undoAction: () => mutate((prev) => ({ ...prev, habits: [...prev.habits, removed] })),
        });
      }
    },
    [state.habits, mutate, pushToast],
  );

  // WATER
  const addWater = useCallback(
    (amountMl: number, dateKey = toLocalDateKey()) => {
      if (!Number.isFinite(amountMl) || amountMl <= 0) return;
      const entryId = uid('w');
      mutate(
        (prev) => ({
          ...prev,
          waterLogs: {
            ...prev.waterLogs,
            [dateKey]: [
              ...(prev.waterLogs[dateKey] ?? []),
              { id: entryId, amountMl, timestamp: new Date().toISOString() },
            ],
          },
        }),
        { entity: 'water', action: 'save', summary: `+${amountMl} ml` },
      );
    },
    [mutate],
  );

  const undoLastWater = useCallback(
    (dateKey = toLocalDateKey()) => {
      mutate(
        (prev) => {
          const list = prev.waterLogs[dateKey] ?? [];
          if (list.length === 0) return prev;
          return {
            ...prev,
            waterLogs: { ...prev.waterLogs, [dateKey]: list.slice(0, -1) },
          };
        },
        { entity: 'water', action: 'delete', summary: 'Removed water entry' },
      );
    },
    [mutate],
  );

  const removeWaterEntry = useCallback(
    (entryId: string, dateKey = toLocalDateKey()) => {
      mutate(
        (prev) => ({
          ...prev,
          waterLogs: {
            ...prev.waterLogs,
            [dateKey]: (prev.waterLogs[dateKey] ?? []).filter((e) => e.id !== entryId),
          },
        }),
        { entity: 'water', action: 'delete', summary: 'Removed water entry' },
      );
    },
    [mutate],
  );

  // SLEEP
  const saveSleep = useCallback(
    (record: Omit<SleepRecord, 'durationMinutes' | 'updatedAt'>) => {
      const durationMinutes = computeSleepDurationMinutes(record.bedtimeMinutes, record.wakeMinutes);
      mutate(
        (prev) => ({
          ...prev,
          sleepLogs: {
            ...prev.sleepLogs,
            [record.date]: {
              ...record,
              durationMinutes,
              updatedAt: new Date().toISOString(),
            },
          },
        }),
        { entity: 'sleep', action: 'save', summary: `Sleep log ${record.date}` },
      );
      pushToast({ message: 'Sleep record saved', tone: 'success' });
    },
    [mutate, pushToast],
  );

  const deleteSleep = useCallback(
    (dateKey: string) => {
      mutate(
        (prev) => {
          const nextLogs = { ...prev.sleepLogs };
          delete nextLogs[dateKey];
          return { ...prev, sleepLogs: nextLogs };
        },
        { entity: 'sleep', action: 'delete', summary: `Sleep log ${dateKey}` },
      );
    },
    [mutate],
  );

  // BOOKS
  const saveBook = useCallback(
    (book: Omit<Book, 'id'> & { id?: string }) => {
      const clampedPages = Math.max(0, Math.min(book.totalPages || 1, book.pagesRead));
      const computedCompletedAt =
        book.status === 'completed' ? book.completedAt ?? toLocalDateKey() : undefined;
      mutate(
        (prev) => {
          const payload = {
            ...book,
            pagesRead: book.status === 'completed' ? book.totalPages : clampedPages,
            completedAt: computedCompletedAt,
          };
          if (book.id) {
            return {
              ...prev,
              books: prev.books.map((b) => (b.id === book.id ? { ...b, ...payload } : b)),
            };
          }
          return { ...prev, books: [...prev.books, { ...payload, id: uid('bk') }] };
        },
        { entity: 'book', action: 'save', summary: book.title },
      );
      pushToast({ message: book.id ? 'Book updated' : 'Added to bookshelf', tone: 'success' });
    },
    [mutate, pushToast],
  );

  const deleteBook = useCallback(
    (bookId: string) => {
      mutate(
        (prev) => ({ ...prev, books: prev.books.filter((b) => b.id !== bookId) }),
        { entity: 'book', action: 'delete', summary: 'Removed book' },
      );
    },
    [mutate],
  );

  // FOCUS TIMER (timestamp-based so tab switches, reloads, and minimize stay accurate)
  const getTimerElapsedMs = useCallback((timer: ActiveFocusTimer | null, now = Date.now()) => {
    if (!timer) return 0;
    const raw = timer.isRunning ? timer.accumulatedMs + Math.max(0, now - timer.startedAt) : timer.accumulatedMs;
    return Math.min(timer.durationMs, raw);
  }, []);

  const startFocus = useCallback(
    (mode: FocusMode, durationMinutes: number, category: string) => {
      const activeTimer: ActiveFocusTimer = {
        id: uid('tmr'),
        mode,
        category,
        durationMs: Math.max(1, durationMinutes) * 60 * 1000,
        startedAt: Date.now(),
        accumulatedMs: 0,
        isRunning: true,
      };
      mutate((prev) => ({ ...prev, activeTimer }));
    },
    [mutate],
  );

  const pauseFocus = useCallback(() => {
    mutate((prev) => {
      const t = prev.activeTimer;
      if (!t || !t.isRunning) return prev;
      const elapsed = Math.min(t.durationMs, t.accumulatedMs + Math.max(0, Date.now() - t.startedAt));
      return {
        ...prev,
        activeTimer: { ...t, accumulatedMs: elapsed, isRunning: false },
      };
    });
  }, [mutate]);

  const resumeFocus = useCallback(() => {
    mutate((prev) => {
      const t = prev.activeTimer;
      if (!t || t.isRunning) return prev;
      return {
        ...prev,
        activeTimer: { ...t, startedAt: Date.now(), isRunning: true },
      };
    });
  }, [mutate]);

  const cancelFocus = useCallback(() => {
    mutate((prev) => ({ ...prev, activeTimer: null }));
  }, [mutate]);

  const completeFocus = useCallback(
    (elapsedMsOverride?: number) => {
      dirtyRef.current = true;
      setState((prev) => {
        const t = prev.activeTimer;
        if (!t) return prev;
        const elapsed =
          elapsedMsOverride ??
          (t.isRunning ? t.accumulatedMs + Math.max(0, Date.now() - t.startedAt) : t.accumulatedMs);
        const mins = Math.max(1, Math.round(Math.min(t.durationMs, elapsed) / 60000));
        const session = {
          id: uid('fs'),
          mode: t.mode,
          category: t.category,
          durationMinutes: mins,
          completedAt: new Date().toISOString(),
          date: toLocalDateKey(),
        };
        let next: PlannerState = {
          ...prev,
          activeTimer: null,
          focusSessions: [session, ...prev.focusSessions],
        };
        const newly = evaluateNewAchievements(next);
        if (newly.length > 0) {
          const unlocked = { ...next.achievementsUnlocked };
          const nowIso = new Date().toISOString();
          newly.forEach((id) => (unlocked[id] = nowIso));
          next = { ...next, achievementsUnlocked: unlocked };
        }
        return next;
      });
      pushToast({ message: 'Focus session completed and logged', tone: 'success' });
      sendLocalNotification('Dear, Life', 'Your focus session is complete. Take a gentle breath.', 'focus-done');
    },
    [pushToast],
  );

  // MOOD
  const saveMood = useCallback(
    (record: Omit<MoodRecord, 'updatedAt'>) => {
      mutate(
        (prev) => ({
          ...prev,
          moodLogs: {
            ...prev.moodLogs,
            [record.date]: { ...record, updatedAt: new Date().toISOString() },
          },
        }),
        { entity: 'mood', action: 'save', summary: `Check-in ${record.date}` },
      );
      pushToast({ message: 'Check-in saved', tone: 'success' });
    },
    [mutate, pushToast],
  );

  // JOURNAL
  const saveJournalEntry = useCallback(
    (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): JournalEntry => {
      const nowIso = new Date().toISOString();
      const saved: JournalEntry = {
        ...entry,
        id: entry.id || uid('jr'),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      mutate(
        (prev) => {
          const existing = entry.id ? prev.journalEntries.find((j) => j.id === entry.id) : undefined;
          const merged: JournalEntry = existing ? { ...existing, ...entry, updatedAt: nowIso } : saved;
          const entries = existing
            ? prev.journalEntries.map((j) => (j.id === entry.id ? merged : j))
            : [merged, ...prev.journalEntries];
          return { ...prev, journalEntries: entries };
        },
        { entity: 'journal', action: 'save', summary: entry.title || 'Journal entry' },
      );
      pushToast({ message: 'Journal entry saved', tone: 'success' });
      return saved;
    },
    [mutate, pushToast],
  );

  const deleteJournalEntry = useCallback(
    (entryId: string) => {
      const removed = state.journalEntries.find((j) => j.id === entryId);
      mutate(
        (prev) => ({
          ...prev,
          journalEntries: prev.journalEntries.filter((j) => j.id !== entryId),
        }),
        { entity: 'journal', action: 'delete', summary: removed?.title ?? 'Journal entry' },
      );
      if (removed) {
        pushToast({
          message: 'Entry deleted',
          undoAction: () => mutate((prev) => ({ ...prev, journalEntries: [removed, ...prev.journalEntries] })),
        });
      }
    },
    [state.journalEntries, mutate, pushToast],
  );

  const saveJournalDraft = useCallback((draft: Omit<JournalDraft, 'updatedAt'>) => {
    setState((prev) => ({
      ...prev,
      journalDrafts: {
        ...prev.journalDrafts,
        [draft.key]: { ...draft, updatedAt: new Date().toISOString() },
      },
    }));
  }, []);

  const clearJournalDraft = useCallback((key: string) => {
    setState((prev) => {
      const drafts = { ...prev.journalDrafts };
      delete drafts[key];
      return { ...prev, journalDrafts: drafts };
    });
  }, []);

  // TASKS
  const saveTask = useCallback(
    (task: Omit<Task, 'id' | 'order' | 'archived'> & { id?: string; order?: number; archived?: boolean }) => {
      mutate(
        (prev) => {
          if (task.id) {
            return {
              ...prev,
              tasks: prev.tasks.map((t) => (t.id === task.id ? { ...t, ...task } : t)),
            };
          }
          const maxOrder = prev.tasks.reduce((m, t) => Math.max(m, t.order), -1);
          const created: Task = {
            ...task,
            id: uid('tsk'),
            archived: false,
            order: maxOrder + 1,
          };
          return { ...prev, tasks: [...prev.tasks, created] };
        },
        { entity: 'task', action: 'save', summary: task.title },
      );
    },
    [mutate],
  );

  const toggleTask = useCallback(
    (taskId: string) => {
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextDone = !target.completed;
      mutate(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskId
              ? { ...t, completed: nextDone, completedAt: nextDone ? new Date().toISOString() : undefined }
              : t,
          ),
        }),
        { entity: 'task', action: 'save', summary: target.title },
      );
      if (nextDone) {
        pushToast({
          message: `Completed "${target.title}"`,
          undoAction: () =>
            mutate((prev) => ({
              ...prev,
              tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: false, completedAt: undefined } : t)),
            })),
        });
      }
    },
    [state.tasks, mutate, pushToast],
  );

  const toggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      mutate(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  subtasks: t.subtasks.map((s) =>
                    s.id === subtaskId ? { ...s, completed: !s.completed } : s,
                  ),
                }
              : t,
          ),
        }),
        { entity: 'task', action: 'save', summary: 'Updated subtask' },
      );
    },
    [mutate],
  );

  const reorderTask = useCallback(
    (taskId: string, direction: 'up' | 'down') => {
      mutate((prev) => {
        const sorted = [...prev.tasks].sort((a, b) => a.order - b.order);
        const idx = sorted.findIndex((t) => t.id === taskId);
        const swap = direction === 'up' ? idx - 1 : idx + 1;
        if (idx === -1 || swap < 0 || swap >= sorted.length) return prev;
        [sorted[idx], sorted[swap]] = [sorted[swap], sorted[idx]];
        const reordered = sorted.map((t, i) => ({ ...t, order: i }));
        return { ...prev, tasks: reordered };
      });
    },
    [mutate],
  );

  const archiveTask = useCallback(
    (taskId: string) => {
      mutate((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, archived: !t.archived } : t)),
      }));
    },
    [mutate],
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      const removed = state.tasks.find((t) => t.id === taskId);
      mutate(
        (prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }),
        { entity: 'task', action: 'delete', summary: removed?.title ?? 'Task' },
      );
      if (removed) {
        pushToast({
          message: `Deleted "${removed.title}"`,
          undoAction: () => mutate((prev) => ({ ...prev, tasks: [...prev.tasks, removed] })),
        });
      }
    },
    [state.tasks, mutate, pushToast],
  );

  // EVENTS
  const saveEvent = useCallback(
    (event: Omit<CalendarEvent, 'id'> & { id?: string }) => {
      mutate(
        (prev) => {
          if (event.id) {
            return {
              ...prev,
              events: prev.events.map((e) => (e.id === event.id ? { ...e, ...event } : e)),
            };
          }
          return { ...prev, events: [...prev.events, { ...event, id: uid('evt') }] };
        },
        { entity: 'event', action: 'save', summary: event.title },
      );
    },
    [mutate],
  );

  const deleteEvent = useCallback(
    (eventId: string) => {
      mutate(
        (prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== eventId) }),
        { entity: 'event', action: 'delete', summary: 'Event removed' },
      );
    },
    [mutate],
  );

  // GOALS
  const saveGoal = useCallback(
    (goal: Omit<Goal, 'id' | 'createdAt' | 'archived'> & { id?: string; archived?: boolean }) => {
      mutate(
        (prev) => {
          if (goal.id) {
            return {
              ...prev,
              goals: prev.goals.map((g) => (g.id === goal.id ? { ...g, ...goal } : g)),
            };
          }
          const created: Goal = {
            ...goal,
            id: uid('gl'),
            archived: false,
            createdAt: toLocalDateKey(),
          };
          return { ...prev, goals: [...prev.goals, created] };
        },
        { entity: 'goal', action: 'save', summary: goal.title },
      );
      pushToast({ message: goal.id ? 'Goal updated' : 'Goal created', tone: 'success' });
    },
    [mutate, pushToast],
  );

  const toggleGoalMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      mutate(
        (prev) => ({
          ...prev,
          goals: prev.goals.map((g) => {
            if (g.id !== goalId) return g;
            const milestones = g.milestones.map((m) =>
              m.id === milestoneId
                ? {
                    ...m,
                    completed: !m.completed,
                    completedAt: !m.completed ? toLocalDateKey() : undefined,
                  }
                : m,
            );
            return { ...g, milestones };
          }),
        }),
        { entity: 'goal', action: 'save', summary: 'Updated milestone' },
      );
    },
    [mutate],
  );

  const archiveGoal = useCallback(
    (goalId: string) => {
      mutate((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === goalId ? { ...g, archived: !g.archived } : g)),
      }));
    },
    [mutate],
  );

  const deleteGoal = useCallback(
    (goalId: string) => {
      mutate(
        (prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== goalId) }),
        { entity: 'goal', action: 'delete', summary: 'Goal deleted' },
      );
    },
    [mutate],
  );

  // VISION BOARD
  const saveVisionItem = useCallback(
    (item: Omit<VisionItem, 'id' | 'order'> & { id?: string; order?: number }) => {
      mutate(
        (prev) => {
          if (item.id) {
            return {
              ...prev,
              visionItems: prev.visionItems.map((v) => (v.id === item.id ? { ...v, ...item } : v)),
            };
          }
          const maxOrder = prev.visionItems.reduce((m, v) => Math.max(m, v.order), -1);
          return {
            ...prev,
            visionItems: [...prev.visionItems, { ...item, id: uid('vis'), order: maxOrder + 1 }],
          };
        },
        { entity: 'vision', action: 'save', summary: item.title },
      );
    },
    [mutate],
  );

  const deleteVisionItem = useCallback(
    (id: string) => {
      mutate(
        (prev) => ({ ...prev, visionItems: prev.visionItems.filter((v) => v.id !== id) }),
        { entity: 'vision', action: 'delete', summary: 'Vision item removed' },
      );
    },
    [mutate],
  );

  const reorderVisionItem = useCallback(
    (id: string, direction: 'up' | 'down') => {
      mutate((prev) => {
        const sorted = [...prev.visionItems].sort((a, b) => a.order - b.order);
        const idx = sorted.findIndex((v) => v.id === id);
        const swap = direction === 'up' ? idx - 1 : idx + 1;
        if (idx === -1 || swap < 0 || swap >= sorted.length) return prev;
        [sorted[idx], sorted[swap]] = [sorted[swap], sorted[idx]];
        return { ...prev, visionItems: sorted.map((v, i) => ({ ...v, order: i })) };
      });
    },
    [mutate],
  );

  // LIFE BALANCE
  const updateLifeCategory = useCallback(
    (category: LifeCategory) => {
      mutate(
        (prev) => ({
          ...prev,
          lifeCategories: prev.lifeCategories.map((c) => (c.id === category.id ? category : c)),
        }),
        { entity: 'balance', action: 'save', summary: category.name },
      );
    },
    [mutate],
  );

  const addLifeCategory = useCallback(
    (name: string, color: string, goal: string) => {
      mutate((prev) => ({
        ...prev,
        lifeCategories: [
          ...prev.lifeCategories,
          {
            id: uid('lc'),
            name,
            color,
            satisfaction: 5,
            goal,
            reflection: '',
            linkedTags: [name],
          },
        ],
      }));
    },
    [mutate],
  );

  const deleteLifeCategory = useCallback(
    (id: string) => {
      mutate((prev) => ({
        ...prev,
        lifeCategories: prev.lifeCategories.filter((c) => c.id !== id),
      }));
    },
    [mutate],
  );

  const saveLifeSnapshot = useCallback(() => {
    mutate((prev) => {
      const scores: Record<string, number> = {};
      prev.lifeCategories.forEach((c) => (scores[c.id] = c.satisfaction));
      return {
        ...prev,
        lifeSnapshots: [
          { id: uid('snap'), date: toLocalDateKey(), scores },
          ...prev.lifeSnapshots.slice(0, 11),
        ],
      };
    });
    pushToast({ message: 'Life balance check-in recorded', tone: 'success' });
  }, [mutate, pushToast]);

  // FITNESS
  const saveWorkout = useCallback(
    (workout: Omit<WorkoutSession, 'id' | 'createdAt'> & { id?: string }, completionId?: string) => {
      const newId = workout.id ? undefined : completionId ?? uid('wo');
      if (newId && !(stateRef.current.workouts ?? []).some(w => w.id === newId)) {
        const pending = pendingWorkoutEvents.current.get(accountScope) ?? new Set<string>();
        pending.add(newId);
        pendingWorkoutEvents.current.set(accountScope, pending);
      }
      mutate(
        (prev) => {
          const list = prev.workouts ?? [];
          if (completionId && list.some(w => w.id === completionId)) return prev;
          if (workout.id) {
            return {
              ...prev,
              workouts: list.map((w) => (w.id === workout.id ? { ...w, ...workout } : w)),
            };
          }
          const created: WorkoutSession = {
            ...workout,
            id: newId!,
            createdAt: new Date().toISOString(),
          };
          return { ...prev, workouts: [created, ...list] };
        },
        { entity: 'fitness', action: 'save', summary: workout.title },
      );
      pushToast({ message: workout.id ? 'Workout update submitted' : 'Workout save submitted' });
    },
    [mutate, pushToast, accountScope],
  );

  const deleteWorkout = useCallback(
    (workoutId: string) => {
      const removed = (state.workouts ?? []).find((w) => w.id === workoutId);
      mutate(
        (prev) => ({
          ...prev,
          workouts: (prev.workouts ?? []).filter((w) => w.id !== workoutId),
        }),
        { entity: 'fitness', action: 'delete', summary: removed?.title ?? 'Workout' },
      );
      if (removed) {
        pushToast({
          message: `Removed "${removed.title}"`,
          undoAction: () =>
            mutate((prev) => ({ ...prev, workouts: (prev.workouts ?? []).some(w => w.id === removed.id) ? prev.workouts : [removed, ...(prev.workouts ?? [])] })),
        });
      }
    },
    [state.workouts, mutate, pushToast],
  );

  const addSteps = useCallback(
    (delta: number, dateKey = toLocalDateKey()) => {
      if (!Number.isFinite(delta)) return;
      mutate(
        (prev) => {
          const cur = prev.stepLogs?.[dateKey] ?? 0;
          const next = Math.max(0, Math.round((Number.isFinite(cur) ? cur : 0) + delta));
          if (!Number.isFinite(next)) return prev;
          return {
            ...prev,
            stepLogs: { ...(prev.stepLogs ?? {}), [dateKey]: next },
          };
        },
        { entity: 'fitness', action: 'save', summary: 'Updated steps' },
      );
    },
    [mutate],
  );

  const setSteps = useCallback(
    (steps: number, dateKey = toLocalDateKey()) => {
      if (!Number.isFinite(steps)) return;
      const safe = Math.max(0, Math.round(steps));
      mutate(
        (prev) => ({
          ...prev,
          stepLogs: { ...(prev.stepLogs ?? {}), [dateKey]: safe },
        }),
        { entity: 'fitness', action: 'save', summary: 'Set steps' },
      );
    },
    [mutate],
  );

  const saveFitnessPlanDay = useCallback(
    (day: FitnessPlanDay) => {
      const valid = normalizePlanDay(day);
      if (!valid) { pushToast({ message: 'Invalid workout day or duration.' }); return; }
      mutate(
        (prev) => ({
          ...prev,
          fitnessPlan: upsertPlanDay(prev.fitnessPlan ?? [], valid),
        }),
        { entity: 'fitness', action: 'save', summary: `Plan: ${day.label}` },
      );
      pushToast({ message: `${day.label} plan updated`, tone: 'success' });
    },
    [mutate, pushToast],
  );

  const applyFitnessPlan = useCallback((expected: FitnessPlanDay[], proposed: FitnessPlanDay[]) => {
    mutate(prev => {
      const current = prev.fitnessPlan ?? [];
      const next = approveWeeklyPlan(current, expected, proposed);
      return next === current ? prev : { ...prev, fitnessPlan: next };
    }, { entity: 'fitness', action: 'save', summary: 'Approved weekly plan' });
  }, [mutate]);

  const updateFitnessSettings = useCallback(
    (partial: Partial<FitnessSettings>) => {
      mutate(
        (prev) => {
          const current = prev.fitnessSettings;
          const goal = (value: number | undefined, existing: number | undefined, fallback: number, min: number, max: number) => {
            const n = Number.isFinite(value) ? value! : Number.isFinite(existing) ? existing! : fallback;
            return Math.min(max, Math.max(min, Math.round(n)));
          };
          const p = partial.preferences;
          const preferences = p && ['beginner', 'intermediate', 'advanced'].includes(p.experience) && ['none', 'basic', 'gym'].includes(p.equipment) && Array.isArray(p.activities) && Array.isArray(p.trainingDays) && Number.isFinite(p.sessionMinutes) ? {
            experience: p.experience,
            equipment: p.equipment,
            activities: [...new Set(p.activities.filter(t => ['strength','run','walk','yoga','cycling','hiit','stretch','swim'].includes(t)))],
            trainingDays: [...new Set(p.trainingDays.filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a,b) => a-b),
            sessionMinutes: Math.max(5, Math.min(180, Math.round(p.sessionMinutes))),
          } : current?.preferences;
          const weightUnit = partial.weightUnit ?? current?.weightUnit;
          const distanceUnit = partial.distanceUnit ?? current?.distanceUnit;
          return {
            ...prev,
            fitnessSettings: {
              ...current,
              preferences,
              reminder: partial.reminder && typeof partial.reminder.enabled === 'boolean' && /^([01]\d|2[0-3]):[0-5]\d$/.test(partial.reminder.time) ? { enabled: partial.reminder.enabled, time: partial.reminder.time } : current?.reminder,
              dailyActiveMinutesGoal: goal(partial.dailyActiveMinutesGoal, current?.dailyActiveMinutesGoal, 45, 10, 1440),
              dailyStepsGoal: goal(partial.dailyStepsGoal, current?.dailyStepsGoal, 8000, 1000, Number.MAX_SAFE_INTEGER),
              weeklyWorkoutsGoal: goal(partial.weeklyWorkoutsGoal, current?.weeklyWorkoutsGoal, 5, 1, 14),
              weightUnit: weightUnit === 'lb' ? 'lb' : 'kg',
              distanceUnit: distanceUnit === 'mi' ? 'mi' : 'km',
            },
          };
        },
        { entity: 'fitness', action: 'save', summary: 'Fitness goals updated' },
      );
    },
    [mutate],
  );

  // FINANCE
  const saveTransaction = useCallback(
    (tx: Omit<FinanceTransaction, 'id' | 'createdAt'> & { id?: string }) => {
      const safeAmount = Number.isFinite(tx.amount) ? Math.max(0, Number(tx.amount.toFixed(2))) : 0;
      mutate(
        (prev) => {
          const list = prev.financeTransactions ?? [];
          if (tx.id) {
            return {
              ...prev,
              financeTransactions: list.map((item) =>
                item.id === tx.id ? { ...item, ...tx, amount: safeAmount } : item,
              ),
            };
          }
          const created: FinanceTransaction = {
            ...tx,
            amount: safeAmount,
            id: uid('ftx'),
            createdAt: new Date().toISOString(),
          };
          return { ...prev, financeTransactions: [created, ...list] };
        },
        { entity: 'finance', action: 'save', summary: tx.title },
      );
      pushToast({ message: tx.id ? 'Transaction updated' : 'Transaction logged', tone: 'success' });
    },
    [mutate, pushToast],
  );

  const deleteTransaction = useCallback(
    (txId: string) => {
      const removed = (state.financeTransactions ?? []).find((t) => t.id === txId);
      mutate(
        (prev) => ({
          ...prev,
          financeTransactions: (prev.financeTransactions ?? []).filter((t) => t.id !== txId),
        }),
        { entity: 'finance', action: 'delete', summary: removed?.title ?? 'Transaction' },
      );
      if (removed) {
        pushToast({
          message: `Removed "${removed.title}"`,
          undoAction: () =>
            mutate((prev) => ({
              ...prev,
              financeTransactions: [removed, ...(prev.financeTransactions ?? [])],
            })),
        });
      }
    },
    [state.financeTransactions, mutate, pushToast],
  );

  const saveBudget = useCallback(
    (budget: Omit<FinanceBudget, 'id'> & { id?: string }) => {
      const safeLimit = Number.isFinite(budget.limit) ? Math.max(1, Math.round(budget.limit)) : 100;
      mutate(
        (prev) => {
          const list = prev.financeBudgets ?? [];
          const existing = budget.id
            ? list.find((b) => b.id === budget.id)
            : list.find((b) => b.category === budget.category);
          if (existing) {
            return {
              ...prev,
              financeBudgets: list.map((b) =>
                b.id === existing.id ? { ...b, ...budget, id: existing.id, limit: safeLimit } : b,
              ),
            };
          }
          return {
            ...prev,
            financeBudgets: [...list, { ...budget, id: uid('fbg'), limit: safeLimit }],
          };
        },
        { entity: 'finance', action: 'save', summary: `Budget: ${budget.category}` },
      );
      pushToast({ message: 'Budget saved', tone: 'success' });
    },
    [mutate, pushToast],
  );

  const deleteBudget = useCallback(
    (budgetId: string) => {
      mutate(
        (prev) => ({
          ...prev,
          financeBudgets: (prev.financeBudgets ?? []).filter((b) => b.id !== budgetId),
        }),
        { entity: 'finance', action: 'delete', summary: 'Budget removed' },
      );
    },
    [mutate],
  );

  const saveSavingsGoal = useCallback(
    (goal: Omit<FinanceSavingsGoal, 'id'> & { id?: string }) => {
      const safeTarget = Number.isFinite(goal.targetAmount) ? Math.max(1, Number(goal.targetAmount)) : 100;
      const safeSaved = Number.isFinite(goal.savedAmount) ? Math.max(0, Number(goal.savedAmount)) : 0;
      mutate(
        (prev) => {
          const list = prev.financeSavingsGoals ?? [];
          if (goal.id) {
            return {
              ...prev,
              financeSavingsGoals: list.map((g) =>
                g.id === goal.id ? { ...g, ...goal, targetAmount: safeTarget, savedAmount: safeSaved } : g,
              ),
            };
          }
          return {
            ...prev,
            financeSavingsGoals: [
              ...list,
              { ...goal, id: uid('fsg'), targetAmount: safeTarget, savedAmount: safeSaved },
            ],
          };
        },
        { entity: 'finance', action: 'save', summary: goal.title },
      );
      pushToast({ message: goal.id ? 'Savings goal updated' : 'Savings goal added', tone: 'success' });
    },
    [mutate, pushToast],
  );

  const contributeSavingsGoal = useCallback(
    (goalId: string, delta: number) => {
      if (!Number.isFinite(delta)) return;
      mutate(
        (prev) => ({
          ...prev,
          financeSavingsGoals: (prev.financeSavingsGoals ?? []).map((g) =>
            g.id === goalId
              ? { ...g, savedAmount: Math.max(0, Number((g.savedAmount + delta).toFixed(2))) }
              : g,
          ),
        }),
        { entity: 'finance', action: 'save', summary: 'Savings contribution' },
      );
      pushToast({ message: `Added ${delta >= 0 ? '+' : ''}${delta} to savings`, tone: 'success' });
    },
    [mutate, pushToast],
  );

  const deleteSavingsGoal = useCallback(
    (goalId: string) => {
      mutate(
        (prev) => ({
          ...prev,
          financeSavingsGoals: (prev.financeSavingsGoals ?? []).filter((g) => g.id !== goalId),
        }),
        { entity: 'finance', action: 'delete', summary: 'Savings goal removed' },
      );
    },
    [mutate],
  );

  const updateFinanceSettings = useCallback(
    (partial: Partial<FinanceSettings>) => {
      mutate(
        (prev) => ({
          ...prev,
          financeSettings: {
            currency: 'INR',
            monthlyBudget: 0,
            ...prev.financeSettings,
            ...partial,
          },
        }),
        { entity: 'finance', action: 'save', summary: 'Finance settings updated' },
      );
    },
    [mutate],
  );

  // CONNECTED APPS & INTEGRATIONS
  const updateIntegrationPermissions = useCallback(
    (providerId: IntegrationProviderId, patch: Partial<PermissionMap>) => {
      mutate(
        (prev) => {
          const intState = prev.integrationState ?? createInitialIntegrationState();
          const conn = intState.connections[providerId] ?? createInitialConnection(providerId);
          return {
            ...prev,
            integrationState: {
              ...intState,
              connections: {
                ...intState.connections,
                [providerId]: {
                  ...conn,
                  permissions: { ...conn.permissions, ...patch },
                  calendarLayerEnabled:
                    typeof patch.calendar_activity === 'boolean'
                      ? patch.calendar_activity
                      : conn.calendarLayerEnabled,
                },
              },
              syncLogs: [
                {
                  id: uid('ilog'),
                  providerId,
                  action: 'permission_updated',
                  status: 'ok',
                  summary: `Updated privacy permissions (${Object.keys(patch).join(', ')}).`,
                  createdAt: new Date().toISOString(),
                },
                ...intState.syncLogs.slice(0, 49),
              ],
            },
          };
        },
        { entity: 'integration', action: 'save', summary: 'Updated permissions' },
      );
    },
    [mutate],
  );

  const updateIntegrationPrefs = useCallback(
    (
      providerId: IntegrationProviderId,
      patch: Partial<Pick<IntegrationConnection, 'calendarLayerEnabled' | 'includeAudiobooksInBookGoals'>>,
    ) => {
      mutate(
        (prev) => {
          const intState = prev.integrationState ?? createInitialIntegrationState();
          const conn = intState.connections[providerId] ?? createInitialConnection(providerId);
          return {
            ...prev,
            integrationState: {
              ...intState,
              connections: {
                ...intState.connections,
                [providerId]: { ...conn, ...patch },
              },
            },
          };
        },
        { entity: 'integration', action: 'save', summary: 'Updated integration preferences' },
      );
    },
    [mutate],
  );

  const addIntegrationSyncLog = useCallback(
    (entry: Omit<IntegrationSyncLog, 'id' | 'createdAt'>) => {
      mutate((prev) => {
        const intState = prev.integrationState ?? createInitialIntegrationState();
        return {
          ...prev,
          integrationState: {
            ...intState,
            syncLogs: [
              { ...entry, id: uid('ilog'), createdAt: new Date().toISOString() },
              ...intState.syncLogs.slice(0, 49),
            ],
          },
        };
      });
    },
    [mutate],
  );

  const disconnectIntegration = useCallback(
    (
      providerId: IntegrationProviderId,
      options: { removeImportedData: boolean; removePrivateJournalOnly?: boolean },
    ) => {
      mutate(
        (prev) => disconnectProviderInState(prev, providerId, options),
        { entity: 'integration', action: 'delete', summary: `Disconnected ${providerId}` },
      );
      pushToast({
        message: options.removeImportedData
          ? 'Disconnected and removed imported activity.'
          : 'Disconnected. Previously imported records were kept.',
        tone: 'default',
      });
    },
    [mutate, pushToast],
  );

  const removeImportedJournalEntry = useCallback(
    (entryId: string) => {
      mutate(
        (prev) => ({
          ...prev,
          journalEntries: prev.journalEntries.filter(
            (e) => !(e.id === entryId && e.source === 'integration'),
          ),
        }),
        { entity: 'journal', action: 'delete', summary: 'Removed imported journal item' },
      );
      pushToast({ message: 'Removed imported note from your journal' });
    },
    [mutate, pushToast],
  );

  // LAYOUT & SETTINGS
  const updateDashboardLayout = useCallback(
    (layout: DashboardWidgetConfig[]) => {
      mutate((prev) => ({ ...prev, dashboardLayout: layout }));
    },
    [mutate],
  );

  const updateSettings = useCallback(
    (partial: Partial<PlannerSettings>) => {
      mutate((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
      }));
    },
    [mutate],
  );

  const updateSanctuaryState = useCallback(
    (partial: Partial<SanctuaryState>) => {
      mutate((prev) => ({
        ...prev,
        sanctuaryState: {
          devotionalDates: prev.sanctuaryState?.devotionalDates ?? [],
          medication: prev.sanctuaryState?.medication ?? [],
          ...partial,
        },
      }));
    },
    [mutate],
  );

  const updatePersonalLifeState = useCallback(
    (partial: Partial<PersonalLifeState>) => {
      mutate((prev) => ({
        ...prev,
        personalLifeState: {
          amDates: prev.personalLifeState?.amDates ?? [],
          pmDates: prev.personalLifeState?.pmDates ?? [],
          bucket: prev.personalLifeState?.bucket ?? [],
          memories: prev.personalLifeState?.memories ?? [],
          ...partial,
        },
      }));
    },
    [mutate],
  );

  const updateWorldState = useCallback(
    (next: WorldCustomizationState | ((current: WorldCustomizationState) => WorldCustomizationState)) => {
      mutate((prev) => {
        const current = normalizeWorldCustomization(prev.worldState);
        const updated = typeof next === 'function' ? next(current) : next;
        return { ...prev, worldState: normalizeWorldCustomization(updated) };
      });
    },
    [mutate],
  );

  const syncNow = useCallback(async (): Promise<boolean> => {
    if (!configured || !user) {
      pushToast({ message: 'Cloud sync activates when Supabase environment variables are configured.' });
      return false;
    }
    if (!isOnlineRef.current) {
      pushToast({ message: 'Still offline. Pending changes remain queued on this device.' });
      return false;
    }
    if (dirtyRef.current) {
      dirtyRef.current = false;
      await queueRecordWrite(accountScope, REDESIGN_RECORD_KEY, stateRef.current, 'upsert', stateRef.current);
      await syncProfileToCloud(user.id, stateRef.current);
    }
    const ok = await flushOutbox(accountScope);
    if (ok) {
      const keys = await listRemoteRecordKeys(user.id);
      setRemoteRecordCount(keys.length);
      const refreshed = await refreshCloudState();
      if (!refreshed) {
        pushToast({ message: 'Uploads complete; cloud refresh deferred or unavailable.' });
        return false;
      }
      pushToast({ message: 'Synced with your Dear, Life cloud account.', tone: 'success' });
    } else {
      pushToast({ message: 'Sync could not complete. Your changes remain queued locally.' });
    }
    return ok;
  }, [configured, user, accountScope, pushToast, refreshCloudState]);

  const flushPendingSync = useCallback(() => {
    void syncNow();
  }, [syncNow]);

  const exportData = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importData = useCallback(
    (json: string): boolean => {
      try {
        const parsed = JSON.parse(json) as Partial<PlannerState>;
        if (!parsed || !Array.isArray(parsed.habits) || !parsed.settings) return false;
        const merged = mergeWithDefaults(parsed);
        dirtyRef.current = true;
        setState(merged);
        pushToast({ message: 'Backup restored locally. Syncing if connected.', tone: 'success' });
        return true;
      } catch {
        return false;
      }
    },
    [pushToast],
  );

  const resetAllData = useCallback(async () => {
    await clearAccountLocalData(accountScope);
    const fresh = createEmptyState();
    dirtyRef.current = Boolean(configured && user);
    setState(fresh);
    await savePlannerState(fresh, accountScope);
    if (configured && user) {
      await queueRecordWrite(accountScope, REDESIGN_RECORD_KEY, fresh, 'upsert', fresh);
    }
    pushToast({ message: 'Workspace reset to a fresh, empty state for this account' });
  }, [accountScope, configured, user, pushToast]);

  const value = useMemo<PlannerContextValue>(
    () => ({
      state,
      ready,
      isOnline,
      syncSnapshot,
      remoteRecordCount,
      toasts,
      dismissToast,
      pushToast,
      toggleHabit,
      incrementHabit,
      saveHabit,
      deleteHabit,
      archiveHabit,
      addWater,
      undoLastWater,
      removeWaterEntry,
      saveSleep,
      deleteSleep,
      saveBook,
      deleteBook,
      startFocus,
      pauseFocus,
      resumeFocus,
      cancelFocus,
      completeFocus,
      getTimerElapsedMs,
      saveMood,
      saveJournalEntry,
      deleteJournalEntry,
      saveJournalDraft,
      clearJournalDraft,
      saveTask,
      toggleTask,
      toggleSubtask,
      reorderTask,
      archiveTask,
      deleteTask,
      saveEvent,
      deleteEvent,
      saveGoal,
      toggleGoalMilestone,
      deleteGoal,
      archiveGoal,
      saveVisionItem,
      deleteVisionItem,
      reorderVisionItem,
      updateLifeCategory,
      addLifeCategory,
      deleteLifeCategory,
      saveLifeSnapshot,
      persistedWorkoutIds,
      saveWorkout,
      deleteWorkout,
      addSteps,
      setSteps,
      saveFitnessPlanDay,
      applyFitnessPlan,
      updateFitnessSettings,
      saveTransaction,
      deleteTransaction,
      saveBudget,
      deleteBudget,
      saveSavingsGoal,
      contributeSavingsGoal,
      deleteSavingsGoal,
      updateFinanceSettings,
      updateIntegrationPermissions,
      updateIntegrationPrefs,
      addIntegrationSyncLog,
      disconnectIntegration,
      removeImportedJournalEntry,
      updateDashboardLayout,
      updateSettings,
      updateSanctuaryState,
      updatePersonalLifeState,
      updateWorldState,
      flushPendingSync,
      syncNow,
      exportData,
      importData,
      resetAllData,
    }),
    [
      state,
      ready,
      isOnline,
      syncSnapshot,
      remoteRecordCount,
      toasts,
      dismissToast,
      pushToast,
      toggleHabit,
      incrementHabit,
      saveHabit,
      deleteHabit,
      archiveHabit,
      addWater,
      undoLastWater,
      removeWaterEntry,
      saveSleep,
      deleteSleep,
      saveBook,
      deleteBook,
      startFocus,
      pauseFocus,
      resumeFocus,
      cancelFocus,
      completeFocus,
      getTimerElapsedMs,
      saveMood,
      saveJournalEntry,
      deleteJournalEntry,
      saveJournalDraft,
      clearJournalDraft,
      saveTask,
      toggleTask,
      toggleSubtask,
      reorderTask,
      archiveTask,
      deleteTask,
      saveEvent,
      deleteEvent,
      saveGoal,
      toggleGoalMilestone,
      deleteGoal,
      archiveGoal,
      saveVisionItem,
      deleteVisionItem,
      reorderVisionItem,
      updateLifeCategory,
      addLifeCategory,
      deleteLifeCategory,
      saveLifeSnapshot,
      persistedWorkoutIds,
      saveWorkout,
      deleteWorkout,
      addSteps,
      setSteps,
      saveFitnessPlanDay,
      applyFitnessPlan,
      updateFitnessSettings,
      saveTransaction,
      deleteTransaction,
      saveBudget,
      deleteBudget,
      saveSavingsGoal,
      contributeSavingsGoal,
      deleteSavingsGoal,
      updateFinanceSettings,
      updateIntegrationPermissions,
      updateIntegrationPrefs,
      addIntegrationSyncLog,
      disconnectIntegration,
      removeImportedJournalEntry,
      updateDashboardLayout,
      updateSettings,
      updateSanctuaryState,
      updatePersonalLifeState,
      updateWorldState,
      flushPendingSync,
      syncNow,
      exportData,
      importData,
      resetAllData,
    ],
  );

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
};

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider');
  return ctx;
}
