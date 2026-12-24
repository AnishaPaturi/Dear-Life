import { validateAIPlan } from '../../lib/fitnessAI';
import { supabase } from '../../lib/supabase';
import { dailyActivity, validWorkouts } from '../../lib/dailyWellness';
import { completedGuidedExercises, availableExercises, createGuidedSession, loadGuidedSession, persistGuidedSession, nextGuidedSet, recordGuidedSet, EXERCISE_LIBRARY, type GuidedSession } from '../../lib/guidedWorkout';
import { suggestAdaptivePlan } from '../../lib/fitnessPlan';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bike,
  Check,
  Dumbbell,
  Flame,
  Footprints,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { restoreActiveWorkout, workoutElapsed, toggleWorkout, workoutCommitted, type ActiveWorkout } from '../../lib/fitnessSession';
import { useAuth } from '../../store/AuthContext';
import { usePlanner } from '../../store/PlannerContext';
import {
  FitnessPlanDay,
  FitnessPreferences,
  WorkoutExercise,
  WorkoutSession,
  WorkoutType,
} from '../../types/planner';
import {
  formatShortDate,
  formatWeekdayShort,
  getLastNDates,
  getWeekDates,
  toLocalDateKey,
  uid,
} from '../../utils/dates';
import { MovementRing } from '../illustrations/MovementRing';
import { Modal } from '../shared/Modal';

const WORKOUT_META: Record<
  WorkoutType,
  {
    label: string;
    group: 'strength' | 'cardio' | 'mindful';
    color: string;
    pastel: string;
    defaultMinutes: number;
    hasDistance: boolean;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  strength: {
    label: 'Strength',
    group: 'strength',
    color: '#A62435',
    pastel: '#F7E7E9',
    defaultMinutes: 45,
    hasDistance: false,
    icon: Dumbbell,
  },
  run: {
    label: 'Run',
    group: 'cardio',
    color: '#D96B43',
    pastel: '#FCEBE3',
    defaultMinutes: 30,
    hasDistance: true,
    icon: Footprints,
  },
  walk: {
    label: 'Walk',
    group: 'cardio',
    color: '#4E7A61',
    pastel: '#E5EFE8',
    defaultMinutes: 35,
    hasDistance: true,
    icon: Footprints,
  },
  cycling: {
    label: 'Cycling',
    group: 'cardio',
    color: '#4A89AA',
    pastel: '#E5F2F8',
    defaultMinutes: 45,
    hasDistance: true,
    icon: Bike,
  },
  yoga: {
    label: 'Yoga',
    group: 'mindful',
    color: '#6E72B0',
    pastel: '#EAEBF7',
    defaultMinutes: 25,
    hasDistance: false,
    icon: Wind,
  },
  hiit: {
    label: 'HIIT',
    group: 'cardio',
    color: '#C87858',
    pastel: '#F9ECE6',
    defaultMinutes: 25,
    hasDistance: false,
    icon: Zap,
  },
  stretch: {
    label: 'Mobility',
    group: 'mindful',
    color: '#5B9A76',
    pastel: '#E6F2EB',
    defaultMinutes: 20,
    hasDistance: false,
    icon: Sparkles,
  },
  swim: {
    label: 'Swim',
    group: 'cardio',
    color: '#4E8FA8',
    pastel: '#E4F1F6',
    defaultMinutes: 35,
    hasDistance: true,
    icon: Waves,
  },
};

const QUICK_TEMPLATES: { type: WorkoutType; title: string; minutes: number }[] = [
  { type: 'strength', title: 'Full body strength', minutes: 45 },
  { type: 'run', title: 'Easy outdoor run', minutes: 30 },
  { type: 'walk', title: 'Brisk morning walk', minutes: 30 },
  { type: 'yoga', title: 'Gentle yoga flow', minutes: 25 },
  { type: 'cycling', title: 'Steady cycling ride', minutes: 40 },
  { type: 'stretch', title: 'Stretch & mobility', minutes: 15 },
];

const EFFORT_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Easy',
  2: 'Light',
  3: 'Steady',
  4: 'Strong',
  5: 'All out',
};

function computeExerciseVolume(exercises: WorkoutExercise[]): number {
  return exercises.reduce(
    (sum, ex) =>
      sum + ex.sets.reduce((s, set) => s + Math.max(0, set.reps) * Math.max(0, set.weight), 0),
    0,
  );
}

const RestTimerCard: React.FC = () => {
  const [presetSec, setPresetSec] = useState(60);
  const [remaining, setRemaining] = useState(60);
  const [running, setRunning] = useState(false);

  const deadline = useRef<number | null>(null);
  const pausedMs = useRef(60000);

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      if (deadline.current === null) return;
      const ms = Math.max(0, deadline.current - Date.now());
      setRemaining(Math.ceil(ms / 1000));
      if (ms === 0) {
        deadline.current = null;
        pausedMs.current = 0;
        setRunning(false);
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, [running]);

  const selectPreset = (sec: number) => {
    deadline.current = null;
    pausedMs.current = sec * 1000;
    setRunning(false);
    setPresetSec(sec);
    setRemaining(sec);
  };

  const toggleTimer = () => {
    if (deadline.current !== null) {
      pausedMs.current = Math.max(0, deadline.current - Date.now());
      deadline.current = null;
      setRemaining(Math.ceil(pausedMs.current / 1000));
      setRunning(false);
    } else {
      if (pausedMs.current === 0) pausedMs.current = presetSec * 1000;
      deadline.current = Date.now() + pausedMs.current;
      setRemaining(Math.ceil(pausedMs.current / 1000));
      setRunning(true);
    }
  };

  const pct = remaining / Math.max(1, presetSec);
  const r = 42;
  const circ = 2 * Math.PI * r;
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;

  return (
    <section className="dl-fitness-rest sheet-card flex flex-col justify-between p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-[#2B1B1E]">Rest timer</h2>
          <p className="text-[11px] text-[#6C565A]">Between sets or stretches</p>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-[#F3EAEB] p-0.5">
          {[30, 60, 90, 120].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => selectPreset(s)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium tabular-nums transition-colors ${
                presetSec === s
                  ? 'bg-white text-[#2B1B1E] shadow-xs'
                  : 'text-[#6C565A] hover:text-[#2B1B1E]'
              }`}
            >
              {s < 60 ? `${s}s` : `${s / 60}m`}
            </button>
          ))}
        </div>
      </div>

      <div className="my-4 flex items-center justify-center gap-6">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <svg viewBox="0 0 100 100" className="h-24 w-24 -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r={r} fill="none" stroke="#F1E5E6" strokeWidth="7" />
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke={remaining === 0 ? '#4E7A61' : '#A62435'}
              strokeWidth="7"
              strokeDasharray={`${Math.max(0, pct * circ)} ${circ}`}
              strokeLinecap="round"
              className="transition-all duration-300"
            />
          </svg>
          <span className="font-mono absolute text-lg font-semibold tabular-nums text-[#2B1B1E]">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={toggleTimer}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#A62435] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#8B1C2B] whitespace-nowrap"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? 'Pause' : remaining === 0 ? 'Restart' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => selectPreset(presetSec)}
            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#E6DADB] px-4 py-1.5 text-xs font-medium text-[#6C565A] hover:bg-[#F5EFEE] hover:text-[#2B1B1E] whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <p className="text-[11px] text-[#6C565A]">
        {remaining === 0 ? 'Rest complete — ready for your next set.' : running ? 'Take slow, steady breaths.' : 'Pick an interval to pace recovery.'}
      </p>
    </section>
  );
};

interface DraftWorkoutState {
  id?: string;
  title: string;
  type: WorkoutType;
  date: string;
  durationMinutes: number;
  distance: string;
  calories: string;
  effort: 1 | 2 | 3 | 4 | 5;
  notes: string;
  exercises: WorkoutExercise[];
}

export const FitnessView: React.FC = () => {
  const { accountScope } = useAuth();
  return <FitnessAccountView key={accountScope} accountScope={accountScope} />;
};

const FitnessAccountView: React.FC<{ accountScope: string }> = ({ accountScope }) => {
  const {
    state,
    persistedWorkoutIds,
    saveWorkout,
    deleteWorkout,
    addSteps,
    setSteps,
    saveFitnessPlanDay,
    applyFitnessPlan,
    updateFitnessSettings,
  } = usePlanner();

  const today = toLocalDateKey();
  const workouts = state.workouts ?? [];
  const stepLogs = state.stepLogs ?? {};
  const plan = state.fitnessPlan ?? [];
  const goalSettings = state.fitnessSettings ?? {
    dailyActiveMinutesGoal: 45,
    dailyStepsGoal: 8000,
    weeklyWorkoutsGoal: 5,
    weightUnit: 'kg' as const,
    distanceUnit: 'km' as const,
  };

  const [previewBase, setPreviewBase] = useState<{plan: FitnessPlanDay[]; preferences: string; baseline: string} | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const aiLock = useRef(false);
  const [aiMessage, setAiMessage] = useState('');
  const [suggestedPlan, setSuggestedPlan] = useState<FitnessPlanDay[]>([]);
  const [preferenceDraft, setPreferenceDraft] = useState<FitnessPreferences | null>(null);
  const savedPreferences = state.fitnessSettings?.preferences;
  const previewBaseline = savedPreferences ? JSON.stringify(suggestAdaptivePlan(savedPreferences, workouts, today)) : '';
  const previewStale = !previewBase || JSON.stringify(plan) !== JSON.stringify(previewBase.plan) || JSON.stringify(savedPreferences) !== previewBase.preferences || previewBaseline !== previewBase.baseline;
  const preferenceInputClass = 'mt-1 w-full rounded-lg border border-[#E3D5D7] bg-transparent px-3 py-2 text-sm';
  const preferenceComplete = !!savedPreferences && savedPreferences.activities.length > 0 && savedPreferences.trainingDays.length > 0 && (savedPreferences.experience !== 'beginner' || savedPreferences.activities.some(t => t !== 'hiit'));
  const draftComplete = !!preferenceDraft && preferenceDraft.activities.length > 0 && preferenceDraft.trainingDays.length > 0 && Number.isInteger(preferenceDraft.sessionMinutes) && preferenceDraft.sessionMinutes >= 5 && preferenceDraft.sessionMinutes <= 180 && (preferenceDraft.experience !== 'beginner' || preferenceDraft.activities.some(t => t !== 'hiit'));
  const editPreferences = () => setPreferenceDraft(savedPreferences ? {
    ...savedPreferences, activities: [...savedPreferences.activities], trainingDays: [...savedPreferences.trainingDays],
  } : { experience: 'beginner', equipment: 'none', activities: [], trainingDays: [], sessionMinutes: 30 });

  const [section, setSection] = useState<'overview' | 'workouts' | 'schedule'>('overview');
  const [groupFilter, setGroupFilter] = useState<'all' | 'strength' | 'cardio' | 'mindful'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingSteps, setEditingSteps] = useState(false);
  const [stepsInput, setStepsInput] = useState('');
  const [selectedChartDay, setSelectedChartDay] = useState<string>(today);
  const [activityMonth, setActivityMonth] = useState(today.slice(0,7));
  const monthStart = new Date(activityMonth + '-01T12:00:00');
  const monthLength = new Date(monthStart.getFullYear(),monthStart.getMonth()+1,0).getDate();
  const shiftMonth = (delta: number) => { const d = new Date(monthStart); d.setMonth(d.getMonth()+delta); setActivityMonth(toLocalDateKey(d).slice(0,7)); };

  // Modal state for logging/editing workouts
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<DraftWorkoutState>({
    title: '',
    type: 'strength',
    date: today,
    durationMinutes: 45,
    distance: '',
    calories: '',
    effort: 3,
    notes: '',
    exercises: [],
  });

  // Modal state for editing a weekly schedule day
  const [editingPlanDay, setEditingPlanDay] = useState<FitnessPlanDay | null>(null);

  const last7 = useMemo(() => getLastNDates(7, today), [today]);
  const weekDates = useMemo(() => getWeekDates(today), [today]);

  const todayWorkouts = useMemo(
    () => workouts.filter((w) => w.date === today),
    [workouts, today],
  );
  const todayActiveMins = dailyActivity(todayWorkouts, today).minutes;
  const todaySteps = stepLogs[today] ?? 0;

  const weekWorkouts = useMemo(
    () => validWorkouts(workouts, weekDates),
    [workouts, weekDates],
  );
  const weekMinutes = weekWorkouts.reduce((sum, w) => sum + w.durationMinutes, 0);
  const weekCalories = weekWorkouts.reduce((sum, w) => sum + (typeof w.calories === 'number' && Number.isFinite(w.calories) && w.calories >= 0 ? w.calories : 0), 0);

  // Consecutive days with at least one logged workout
  const streakDays = useMemo(() => {
    const workoutDates = new Set(workouts.map((w) => w.date));
    let streak = 0;
    const cursor = new Date();
    // Allow streak to stay alive if user hasn't worked out today yet but did yesterday
    if (!workoutDates.has(toLocalDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (workoutDates.has(toLocalDateKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }, [workouts]);

  const filteredWorkouts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...workouts]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .filter((w) => {
        if (groupFilter !== 'all' && WORKOUT_META[w.type].group !== groupFilter) return false;
        if (!q) return true;
        return (
          w.title.toLowerCase().includes(q) ||
          WORKOUT_META[w.type].label.toLowerCase().includes(q) ||
          w.notes.toLowerCase().includes(q)
        );
      });
  }, [workouts, groupFilter, searchQuery]);

  const maxBarMins = useMemo(() => {
    const dayTotals = last7.map((dk) =>
      workouts.filter((w) => w.date === dk).reduce((s, w) => s + w.durationMinutes, 0),
    );
    return Math.max(goalSettings.dailyActiveMinutesGoal, ...dayTotals, 30);
  }, [last7, workouts, goalSettings.dailyActiveMinutesGoal]);

  const reviewingLiveWorkout = useRef(false);
  const submittedWorkout = useRef(false);
  const openNewWorkout = (preset?: { type: WorkoutType; title?: string; minutes?: number; date?: string }) => {
    reviewingLiveWorkout.current = false;
    submittedWorkout.current = false;
    const type = preset?.type ?? 'strength';
    const meta = WORKOUT_META[type];
    setDraft({
      title: preset?.title ?? '',
      type,
      date: preset?.date ?? today,
      durationMinutes: preset?.minutes ?? meta.defaultMinutes,
      distance: '',
      calories: '',
      effort: 3,
      notes: '',
      exercises:
        type === 'strength'
          ? [
              {
                id: uid('ex'),
                name: '',
                sets: [{ id: uid('set'), reps: 10, weight: 0 }],
              },
            ]
          : [],
    });
    setModalOpen(true);
  };

  const openEditWorkout = (w: WorkoutSession) => {
    reviewingLiveWorkout.current = false;
    submittedWorkout.current = false;
    setDraft({
      id: w.id,
      title: w.title,
      type: w.type,
      date: w.date,
      durationMinutes: w.durationMinutes,
      distance: w.distance != null ? String(w.distance) : '',
      calories: w.calories != null ? String(w.calories) : '',
      effort: w.effort,
      notes: w.notes,
      exercises: w.exercises.map((ex) => ({
        ...ex,
        sets: ex.sets.map((s) => ({ ...s })),
      })),
    });
    setModalOpen(true);
  };

  const handleSaveWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittedWorkout.current || (reviewingLiveWorkout.current && !activeWorkout)) return;
    submittedWorkout.current = true;
    const cleanedExercises = draft.exercises
      .filter((ex) => ex.name.trim().length > 0)
      .map((ex) => ({
        ...ex,
        name: ex.name.trim(),
        sets: ex.sets.map(set => ({
          ...set,
          reps: Number.isFinite(set.reps) ? Math.max(0, Math.round(set.reps)) : 0,
          weight: Number.isFinite(set.weight) ? Math.max(0, set.weight) : 0,
        })),
      }));
    const distanceNum = draft.distance.trim() ? Number(draft.distance) : undefined;
    const caloriesNum = draft.calories.trim() ? Number(draft.calories) : undefined;

    saveWorkout({
      id: draft.id,
      title: draft.title.trim() || `${WORKOUT_META[draft.type].label} session`,
      type: draft.type,
      date: draft.date,
      durationMinutes: Number.isFinite(Number(draft.durationMinutes)) ? Math.max(1, Number(draft.durationMinutes)) : 1,
      distance: distanceNum !== undefined && Number.isFinite(distanceNum) && distanceNum >= 0 ? distanceNum : undefined,
      calories: caloriesNum !== undefined && Number.isFinite(caloriesNum) && caloriesNum >= 0 ? Math.round(caloriesNum) : undefined,
      effort: draft.effort,
      notes: draft.notes.trim(),
      exercises: cleanedExercises,
    }, reviewingLiveWorkout.current ? activeWorkout?.id : undefined);
    if (reviewingLiveWorkout.current) {
      reviewingLiveWorkout.current = false;
    }
    setModalOpen(false);
  };

  const addExercise = () => {
    setDraft((prev) => ({
      ...prev,
      exercises: [
        ...prev.exercises,
        {
          id: uid('ex'),
          name: '',
          sets: [{ id: uid('set'), reps: 10, weight: 0 }],
        },
      ],
    }));
  };

  const addSetToExercise = (exId: string) => {
    setDraft((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            { id: uid('set'), reps: last?.reps ?? 10, weight: last?.weight ?? 0 },
          ],
        };
      }),
    }));
  };

  const activeKey = 'dearlife:active-workout:v1:' + accountScope;
  const [storageError, setStorageError] = useState(false);
  const [activeWorkout, setActiveWorkoutState] = useState<ActiveWorkout | null>(() => {
    try {
      return restoreActiveWorkout(localStorage.getItem(activeKey), () => uid('wo'));
    } catch { /* Storage may be unavailable. */ }
    return null;
  });
  const activeWorkoutRef = useRef(activeWorkout);
  const setActiveWorkout = (update: ActiveWorkout | null | ((previous: ActiveWorkout | null) => ActiveWorkout | null)) => {
    const next = typeof update === 'function' ? update(activeWorkoutRef.current) : update;
    try {
      if (next) localStorage.setItem(activeKey, JSON.stringify(next));
      else localStorage.removeItem(activeKey);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
    activeWorkoutRef.current = next;
    setActiveWorkoutState(next);
  };
  useEffect(() => {
    if (activeWorkout && workoutCommitted(activeWorkout, persistedWorkoutIds)) {
      setActiveWorkout(null);
    }
  }, [activeWorkout, persistedWorkoutIds]);
  const [clock, setClock] = useState(Date.now);
  useEffect(() => {
    if (activeWorkout?.startedAt == null) return;
    const tick = () => setClock(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [activeWorkout?.startedAt]);
  const [guided, setGuided] = useState<GuidedSession | null>(() => {
    try { return activeWorkout ? loadGuidedSession(localStorage, accountScope, activeWorkout.id) : null; } catch { return null; }
  });
  const [guidedError, setGuidedError] = useState('');
  const [chosenExercises, setChosenExercises] = useState<string[]>([]);
  const [setsPerExercise, setSetsPerExercise] = useState(1);
  const [targetReps, setTargetReps] = useState(8);
  const [restSeconds, setRestSeconds] = useState(guided?.restSeconds ?? 60);
  const guidedRestUntil = guided?.workoutId === activeWorkout?.id ? guided?.restUntil ?? 0 : 0;
  const [guidedRestNow, setGuidedRestNow] = useState(Date.now);
  useEffect(() => {
    if (!guidedRestUntil) return;
    let timer: number | undefined;
    const tick = () => {
      const now = Date.now();
      setGuidedRestNow(now);
      if (now >= guidedRestUntil && timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      }
    };
    tick();
    if (Date.now() < guidedRestUntil) timer = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      if (timer !== undefined) window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, [guidedRestUntil]);
  const [actualReps, setActualReps] = useState(String(guided ? nextGuidedSet(guided)?.targetReps ?? 8 : 8));
  const [actualWeight, setActualWeight] = useState('0');
  const currentGuided = guided?.workoutId === activeWorkout?.id ? guided : null;
  const currentSet = currentGuided ? nextGuidedSet(currentGuided) : undefined;
  const guidedRef = useRef(guided);
  const saveGuided = (next: GuidedSession) => {
    if (guidedRef.current !== guided || next.workoutId !== activeWorkoutRef.current?.id) return false;
    try { persistGuidedSession(localStorage, accountScope, next); guidedRef.current = next; setGuided(next); setGuidedError(''); return true; }
    catch { setGuidedError('Could not save exercise progress. Retry before continuing.'); return false; }
  };
  useEffect(() => {
    if (!activeWorkout && guided) {
      try { persistGuidedSession(localStorage, accountScope, null); guidedRef.current = null; setGuided(null); }
      catch { setGuidedError('Could not clear saved exercise progress.'); }
    }
  }, [activeWorkout, guided, accountScope]);
  const activeElapsed = activeWorkout ? workoutElapsed(activeWorkout, clock) : 0;

  const selectedDayWorkouts = validWorkouts(workouts, [selectedChartDay]);
  const selectedDayMinutes = selectedDayWorkouts.reduce((s, w) => s + w.durationMinutes, 0);
  const selectedDaySteps = stepLogs[selectedChartDay] ?? 0;

  return (
    <div className="dl-village-fitness space-y-6 anim-fade-up">
      {/* Header & view switcher */}
      <div className="dl-fitness-header flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#2B1B1E]">Fitness</h1>
          <p className="mt-0.5 text-sm text-[#6C565A]">
            Daily movement, strength logs, and weekly rhythm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="dl-fitness-tabs flex flex-wrap items-center gap-1 rounded-lg bg-[#F3EAEB] p-1">
            {([
              ['overview', 'Overview'],
              ['workouts', 'Workouts'],
              ['schedule', 'Schedule'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSection(key)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  section === key
                    ? 'bg-white text-[#2B1B1E] shadow-xs'
                    : 'text-[#6C565A] hover:text-[#2B1B1E]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => openNewWorkout()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#A62435] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#8B1C2B] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Log workout
          </button>
        </div>
      </div>

      <section className="dl-fitness-live sheet-card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-base font-semibold">Live workout</h2>
        {!activeWorkout && <button type="button" className="min-h-[44px] rounded-xl bg-[#A62435] px-4 py-2 text-sm text-white" onClick={() => {
          const now = Date.now();
          setClock(now);
          setActiveWorkout({ id: uid('wo'), startedAt: now, elapsedMs: 0 });
        }}>Start workout</button>}</div>
        {storageError && <p role="alert" className="text-xs text-red-700">Unable to save the active timer on this device.</p>}
        {activeWorkout && <>
          <p role="timer" className="dl-fitness-clock font-mono text-4xl tabular-nums">{Math.floor(activeElapsed / 60000)}:{String(Math.floor(activeElapsed / 1000) % 60).padStart(2, '0')}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-lg border px-3 py-2" onClick={() => {
              const now = Date.now();
              setClock(now);
              setActiveWorkout(prev => prev ? toggleWorkout(prev, now) : null);
            }}>{activeWorkout.startedAt === null ? 'Resume' : 'Pause'}</button>
            <button type="button" disabled={modalOpen} className="rounded-lg border px-3 py-2" onClick={() => {
              if (currentSet && !window.confirm('Some guided sets are still pending. Review completed sets only?')) return;
              const elapsed = workoutElapsed(activeWorkout, Date.now());
              setActiveWorkout({ ...activeWorkout, startedAt: null, elapsedMs: elapsed });
              openNewWorkout({ type: 'strength', minutes: Math.max(1, Math.round(elapsed / 60000)) });
              if (currentGuided) {
                setDraft(prev => ({...prev, exercises: completedGuidedExercises(currentGuided, () => uid('ex'))}));
              }
              reviewingLiveWorkout.current = true;
            }}>Review and log</button>
            <button type="button" className="rounded-lg border px-3 py-2" onClick={() => { if (window.confirm('Discard this active workout timer?')) setActiveWorkout(null); }}>Discard</button>
          </div>
          {(workouts ?? []).some(w => w.id === activeWorkout.id) && !persistedWorkoutIds.has(activeWorkout.id)
            ? <p role="status" className="text-xs text-[#9E1B24]">Workout submitted. Waiting for local storage confirmation. Keep the app open; your timer and completed sets are retained until confirmation.</p>
            : <p className="text-xs">Review and save your workout to add it to history. The timer is saved on this device.</p>}
        </>}
      </section>

      <section className="sheet-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="font-display text-base font-semibold">Fitness preferences</h2>
          <p className="text-xs">Personalize future workout suggestions without changing your existing plan.</p></div>
          {!preferenceDraft && <button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={editPreferences}>{preferenceComplete ? 'Edit preferences' : 'Complete Fitness setup'}</button>}
        </div>
        {preferenceDraft ? <form className="space-y-4" onSubmit={e => {
          e.preventDefault();
          if (!draftComplete) return;
          updateFitnessSettings({ preferences: preferenceDraft });
          setSuggestedPlan([]);
          setPreferenceDraft(null);
        }}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-sm">Experience<select className={preferenceInputClass} value={preferenceDraft.experience} onChange={e => setPreferenceDraft({...preferenceDraft, experience: e.target.value as FitnessPreferences['experience']})}>
              <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
            </select></label>
            <label className="text-sm">Equipment<select className={preferenceInputClass} value={preferenceDraft.equipment} onChange={e => setPreferenceDraft({...preferenceDraft, equipment: e.target.value as FitnessPreferences['equipment']})}>
              <option value="none">None</option><option value="basic">Basic equipment</option><option value="gym">Gym</option>
            </select></label>
            <label className="text-sm">Preferred session minutes<input required type="number" min={5} max={180} className={preferenceInputClass} value={preferenceDraft.sessionMinutes || ''} onChange={e => setPreferenceDraft({...preferenceDraft, sessionMinutes: Number(e.target.value)})}/></label>
          </div>
          <fieldset><legend className="mb-2 text-sm font-medium">Preferred activities</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(Object.keys(WORKOUT_META) as WorkoutType[]).map(type => <label key={type} className="flex items-center gap-2 rounded-lg border p-2 text-sm"><input type="checkbox" checked={preferenceDraft.activities.includes(type)} onChange={e => setPreferenceDraft({...preferenceDraft, activities: e.target.checked ? [...preferenceDraft.activities,type] : preferenceDraft.activities.filter(t=>t!==type)})}/>{WORKOUT_META[type].label}</label>)}
          </div></fieldset>
          <fieldset><legend className="mb-2 text-sm font-medium">Available training days</legend><div className="flex flex-wrap gap-2">
            {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day,i) => <label key={day} className="flex items-center gap-2 rounded-lg border p-2 text-sm"><input type="checkbox" checked={preferenceDraft.trainingDays.includes(i)} onChange={e => setPreferenceDraft({...preferenceDraft, trainingDays: e.target.checked ? [...preferenceDraft.trainingDays,i] : preferenceDraft.trainingDays.filter(d=>d!==i)})}/>{day}</label>)}
          </div></fieldset>
          {!draftComplete && <p className="text-xs">Choose at least one suitable activity and training day, and enter a whole-number session duration between 5 and 180 minutes. Beginners should include an activity other than HIIT.</p>}
          <div className="flex flex-wrap gap-2"><button type="submit" disabled={!draftComplete} className="rounded-lg bg-[#A62435] px-4 py-2 text-sm text-white disabled:opacity-50">Save preferences</button><button type="button" className="rounded-lg border px-4 py-2 text-sm" onClick={()=>setPreferenceDraft(null)}>Cancel</button></div>
        </form> : savedPreferences ? <p className="text-sm capitalize">{savedPreferences.experience} · {savedPreferences.sessionMinutes} min · {savedPreferences.trainingDays.length} available days</p> : <p className="text-sm">No preferences set yet. Manual workouts remain available.</p>}
      </section>

      {savedPreferences && preferenceComplete && <section className="sheet-card space-y-3 p-4">
        <h2 className="font-display text-base font-semibold">Suggested weekly plan</h2>
        <p className="text-xs">Local suggestions use your preferences and recent recorded session durations; they never increase the suggested duration based on history. Not a medical or individualized exercise prescription. Choose activities you can safely access.</p>
        <button type="button" disabled={aiBusy} className="rounded-lg border px-3 py-2 text-sm" onClick={()=>{setAiMessage(''); setPreviewBase({plan: [...plan], preferences: JSON.stringify(savedPreferences), baseline: previewBaseline}); setSuggestedPlan(suggestAdaptivePlan(savedPreferences, workouts, today));}}>Preview adaptive plan</button>
        <button type="button" disabled={aiBusy} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50" onClick={async ()=>{
          if (aiLock.current || !window.confirm('Send proposed activity types and durations to Gemini for optional adjustments?')) return;
          aiLock.current = true; setAiBusy(true); setAiMessage('');
          const baseline = suggestAdaptivePlan(savedPreferences, workouts, today);
          setPreviewBase({plan:[...plan],preferences:JSON.stringify(savedPreferences),baseline:JSON.stringify(baseline)});
          setSuggestedPlan([]);
          try {
            if (!supabase || !navigator.onLine || baseline.length !== 7) throw new Error('Unavailable');
            const {data,error} = await supabase.functions.invoke('gemini-fitness',{body:{plan:baseline.map(({dayIndex,type,targetMinutes})=>({dayIndex,type,targetMinutes}))}});
            const validated = error ? null : validateAIPlan(baseline,data?.plan);
            if (!validated) throw new Error('Unavailable');
            setSuggestedPlan(validated); setAiMessage('AI-assisted preview. Review before applying.');
          } catch {
            setSuggestedPlan(baseline); setAiMessage('AI unavailable or limit reached. Showing your local adaptive plan instead.');
          } finally {aiLock.current=false;setAiBusy(false);}
        }}>{aiBusy?'Preparing AI preview…':'Preview with Gemini'}</button>
        {aiMessage && <p role="status" className="text-xs">{aiMessage}</p>}
        {suggestedPlan.length > 0 && <>
          <div className="space-y-2">{suggestedPlan.map(day=><div key={day.dayIndex} className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm"><span>{day.label}</span><span className="capitalize">{day.focus} · {day.targetMinutes} min</span></div>)}</div>
          <p className="text-xs">Preview only. Applying replaces the entire weekly schedule, not your workout history.</p>
          <button type="button" disabled={aiBusy || previewStale} className="rounded-lg bg-[#A62435] px-3 py-2 text-sm text-white disabled:opacity-50" onClick={()=>{if (previewBase && !previewStale && !aiBusy && window.confirm('Replace your entire weekly workout schedule? Your workout history will be kept.')) {applyFitnessPlan(previewBase.plan, suggestedPlan); setSuggestedPlan([]);}}}>Apply weekly plan</button>
          {previewBase && previewStale && <p className="text-xs">Your settings, schedule or adaptive baseline changed. Generate a new preview before applying.</p>}
          <button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={()=>setSuggestedPlan([])}>Dismiss preview</button>
        </>}
        {(!savedPreferences.activities.length || !savedPreferences.trainingDays.length || (savedPreferences.experience === 'beginner' && savedPreferences.activities.every(t=>t==='hiit'))) && <p className="text-xs">Choose available days and suitable activities in preferences first.</p>}
      </section>}

      {activeWorkout && <section className="sheet-card space-y-3 p-4">
        <h2 className="font-display text-base font-semibold">Guided strength workout</h2>
        {guidedError && <p role="alert" className="text-sm">{guidedError}</p>}
        {!currentGuided ? <>
          <p className="text-xs">Select exercises you can comfortably perform with equipment you have. Choose a manageable number of sets and repetitions.</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{availableExercises(savedPreferences?.equipment ?? 'none').map(ex=><label key={ex.id} className="flex gap-2 rounded-lg border p-2 text-sm"><input type="checkbox" checked={chosenExercises.includes(ex.id)} onChange={e=>setChosenExercises(old=>e.target.checked?[...old,ex.id]:old.filter(id=>id!==ex.id))}/>{ex.name}</label>)}</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3"><label className="text-sm">Sets per exercise<input type="number" min={1} max={5} value={setsPerExercise} onChange={e=>setSetsPerExercise(Number(e.target.value))} className={preferenceInputClass}/></label><label className="text-sm">Target reps<input type="number" min={1} max={30} value={targetReps} onChange={e=>setTargetReps(Number(e.target.value))} className={preferenceInputClass}/></label><label className="text-sm">Rest seconds<input type="number" min={0} max={300} value={restSeconds} onChange={e=>setRestSeconds(Number(e.target.value))} className={preferenceInputClass}/></label></div>
          <button type="button" disabled={!chosenExercises.length || modalOpen || !Number.isInteger(setsPerExercise) || setsPerExercise<1 || setsPerExercise>5 || !Number.isInteger(targetReps) || targetReps<1 || targetReps>30 || !Number.isInteger(restSeconds) || restSeconds<0 || restSeconds>300} className="rounded-lg border px-3 py-2 disabled:opacity-50" onClick={()=>{const allowed=availableExercises(savedPreferences?.equipment ?? 'none'); const next=createGuidedSession(activeWorkout.id,chosenExercises.filter(id=>allowed.some(e=>e.id===id)).flatMap(exerciseId=>Array.from({length:setsPerExercise},()=>({exerciseId,targetReps})))); if(next && saveGuided({...next,restSeconds,restUntil:0})) {setActualReps(String(targetReps)); setActualWeight('0');}}}>Start guided sets</button>
        </> : <>
          <p className="text-sm">{currentGuided.sets.filter(s=>s.status==='completed').length} completed · {currentGuided.sets.filter(s=>s.status==='skipped').length} skipped · {currentGuided.sets.length} total</p>
          {guidedRestUntil>guidedRestNow && <div className="rounded-lg border p-3"><p role="timer">Rest: {Math.ceil((guidedRestUntil-guidedRestNow)/1000)} seconds</p><button type="button" className="underline text-sm" onClick={()=>{if(currentGuided) saveGuided({...currentGuided,restUntil:0});}}>End rest</button></div>}
          {currentSet ? <form className="space-y-2" onSubmit={e=>{e.preventDefault(); const next=recordGuidedSet(currentGuided,currentSet.id,{status:'completed',actualReps:Number(actualReps),weight:Number(actualWeight)}); if(guidedRestUntil<=Date.now() && next!==currentGuided) { const following=nextGuidedSet(next); const now=Date.now(); const seconds=currentGuided.restSeconds ?? 60; if(saveGuided({...next,restSeconds:seconds,restUntil:following && seconds>0 ? now+seconds*1000 : 0})) {setGuidedRestNow(now); if(following) {setActualReps(String(following.targetReps)); setActualWeight('0');}} }}}>
            <p className="font-medium">{EXERCISE_LIBRARY.find(e=>e.id===currentSet.exerciseId)?.name} · Target {currentSet.targetReps} reps</p>
            <div className="grid grid-cols-2 gap-2"><label className="text-sm">Actual reps<input required type="number" min={1} step={1} value={actualReps} onChange={e=>setActualReps(e.target.value)} className={preferenceInputClass}/></label><label className="text-sm">Weight ({goalSettings.weightUnit})<input required type="number" min={0} step="any" value={actualWeight} onChange={e=>setActualWeight(e.target.value)} className={preferenceInputClass}/></label></div>
            <div className="flex flex-wrap gap-2"><button type="submit" disabled={modalOpen || guidedRestUntil>guidedRestNow} className="rounded-lg bg-[#A62435] px-3 py-2 text-white">Complete set</button><button type="button" disabled={modalOpen} className="rounded-lg border px-3 py-2" onClick={()=>{const next=recordGuidedSet(currentGuided,currentSet.id,{status:'skipped'}); if(saveGuided({...next,restUntil:0})) {setActualReps(String(nextGuidedSet(next)?.targetReps ?? 8));setActualWeight('0');}}}>Skip set</button></div>
          </form> : <p className="text-sm">All sets reviewed. Use Review and log to save completed exercises.</p>}
        </>}
      </section>}

      {/* OVERVIEW */}
      {section === 'overview' && <section className="sheet-card space-y-3 p-4 sm:p-5">
        <h2 className="font-display text-lg font-semibold">Activity calendar</h2>
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label="Previous month" onClick={()=>shiftMonth(-1)} className="min-h-[44px] min-w-[44px] rounded-lg border">‹</button>
          <p className="text-sm font-semibold">{monthStart.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</p>
          <button type="button" aria-label="Next month" disabled={activityMonth>=today.slice(0,7)} onClick={()=>shiftMonth(1)} className="min-h-[44px] min-w-[44px] rounded-lg border disabled:opacity-40">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=><span key={d} className="text-center text-[10px] opacity-75">{d}</span>)}
          {Array.from({length:monthStart.getDay()},(_,i)=><span key={'blank'+i}/>)}
          {Array.from({length:monthLength},(_,i)=>{const key=activityMonth+'-'+String(i+1).padStart(2,'0');const records=validWorkouts(workouts,[key]);const mins=records.reduce((sum,w)=>sum+w.durationMinutes,0);return <button key={key} type="button" disabled={key>today} aria-pressed={selectedChartDay===key} aria-label={key+' · '+mins+' workout minutes'} onClick={()=>setSelectedChartDay(key)} className={'min-h-[44px] min-w-0 rounded-lg border text-xs disabled:opacity-30 '+(selectedChartDay===key?'ring-2 ring-[#a99ae8] ':'')+(mins>0?'bg-[#8970bc] text-white':'')}><span>{i+1}</span>{mins>0&&<span className="block text-[9px]">{mins}m</span>}</button>;})}
        </div>
        <div className="rounded-xl border p-3 text-sm"><p className="font-semibold">{formatShortDate(selectedChartDay)} · {selectedDayMinutes} min</p><p className="text-xs opacity-75">{selectedDayWorkouts.length} workouts · {selectedDaySteps.toLocaleString()} steps</p>{selectedDayWorkouts.map(w=><p key={w.id} className="mt-1 text-xs">{w.title} · {w.durationMinutes} min</p>)}</div>
      </section>}
      {section === 'overview' && (
        <div className="space-y-5">
          {/* Hero row: Concentric Movement Ring + Today's Metrics & Steps */}
          <div className="grid gap-4 lg:grid-cols-12 anim-card-rise anim-stagger-1">
            <section className="dl-fitness-rings sheet-card flex flex-col items-center justify-between gap-6 p-5 sm:flex-row lg:col-span-7">
              <div className="flex items-center justify-center">
                <MovementRing
                  activeMinutes={todayActiveMins}
                  activeGoal={goalSettings.dailyActiveMinutesGoal}
                  steps={todaySteps}
                  stepsGoal={goalSettings.dailyStepsGoal}
                  weeklyWorkouts={weekWorkouts.length}
                  weeklyGoal={goalSettings.weeklyWorkoutsGoal}
                  size={196}
                />
              </div>

              <div className="w-full flex-1 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">
                    Today&apos;s movement
                  </h2>
                  <p className="text-xs text-[#6C565A] tabular-nums">
                    {streakDays > 0
                      ? `${streakDays}-day streak · ${weekMinutes} active min this week`
                      : 'Start with a walk, stretch, or quick session today.'}
                  </p>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-[#5A4548]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#D96B43]" />
                      Active minutes
                    </span>
                    <span className="font-semibold text-[#2B1B1E] tabular-nums">
                      {todayActiveMins} / {goalSettings.dailyActiveMinutesGoal} min
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-[#5A4548]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#4E7A61]" />
                      Steps today
                    </span>
                    <span className="font-semibold text-[#2B1B1E] tabular-nums">
                      {todaySteps.toLocaleString()} / {goalSettings.dailyStepsGoal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-[#5A4548]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#A62435]" />
                      Workouts this week
                    </span>
                    <span className="font-semibold text-[#2B1B1E] tabular-nums">
                      {weekWorkouts.length} / {goalSettings.weeklyWorkoutsGoal}
                    </span>
                  </div>
                </div>

                <div className="border-t border-[#F0E6E7] pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6C565A] tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="h-3.5 w-3.5 text-[#D96B43]" />
                      {weekCalories.toLocaleString()} kcal est. this week
                    </span>
                    <button
                      type="button"
                      onClick={() => setSection('schedule')}
                      className="font-medium text-[#A62435] hover:underline whitespace-nowrap"
                    >
                      Edit goals
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick steps counter card */}
            <section className="sheet-card flex flex-col justify-between p-6 lg:col-span-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Steps</h2>
                  <p className="text-xs text-[#6C565A]">
                    Tap to add steps or enter an exact total.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStepsInput(String(todaySteps));
                    setEditingSteps((v) => !v);
                  }}
                  className="text-xs font-medium text-[#A62435] hover:underline whitespace-nowrap"
                >
                  {editingSteps ? 'Cancel' : 'Set exact'}
                </button>
              </div>

              <div className="my-4">
                {editingSteps ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const val = Number(stepsInput);
                      if (!Number.isNaN(val)) setSteps(val, today);
                      setEditingSteps(false);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      required
                      value={stepsInput}
                      onChange={(e) => setStepsInput(e.target.value)}
                      className="flex-1 rounded-xl border border-[#DFB8BA] px-3 py-2 text-base font-semibold tabular-nums text-[#2B1B1E]"
                      aria-label="Total steps today"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#4E7A61] px-4 py-2 text-xs font-medium text-white hover:bg-[#3F654F]"
                    >
                      Save
                    </button>
                  </form>
                ) : (
                  <div>
                    <p className="font-display text-3xl font-semibold tabular-nums text-[#2B1B1E]">
                      {todaySteps.toLocaleString()}
                    </p>
                    <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#EBF2EE]">
                      <div
                        className="h-full rounded-full bg-[#4E7A61] transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.round((todaySteps / Math.max(1, goalSettings.dailyStepsGoal)) * 100))}%`,
                        }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#6C565A] tabular-nums">
                      {Math.max(0, goalSettings.dailyStepsGoal - todaySteps) === 0
                        ? 'Daily step goal reached.'
                        : `${(goalSettings.dailyStepsGoal - todaySteps).toLocaleString()} steps left to reach ${goalSettings.dailyStepsGoal.toLocaleString()}`}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[500, 1000, 2500].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => addSteps(amt, today)}
                    className="bento-pastel-tile inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-[#D4E4DA] bg-[#EEF5F0] px-2 text-xs font-medium text-[#2E523D] transition-colors hover:bg-[#E1EFE6] tabular-nums"
                  >
                    <Plus className="h-3 w-3" />
                    {amt.toLocaleString()}
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Quick Start pastel bento templates (matches TodayDashboard Habits visual language) */}
          <section className="sheet-card p-5 anim-card-rise anim-stagger-2">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Quick start</h2>
                <span className="text-xs text-[#6C565A]">Pick a session to log fast</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {QUICK_TEMPLATES.map((tpl) => {
                const meta = WORKOUT_META[tpl.type];
                const Icon = meta.icon;
                return (
                  <button
                    key={tpl.title}
                    type="button"
                    onClick={() => openNewWorkout(tpl)}
                    className="bento-pastel-tile group flex min-h-[96px] flex-col justify-between rounded-[16px] border p-3 text-left transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98]"
                    style={{
                      backgroundColor: meta.pastel,
                      borderColor: 'rgba(43,27,30,0.06)',
                    }}
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/80"
                      style={{ color: meta.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="mt-2 min-w-0">
                      <p className="truncate text-xs font-semibold text-[#2B1B1E]">{tpl.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#6C565A] tabular-nums">
                        {tpl.minutes} min · {meta.label}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 7-day active minutes chart + Live Rest Timer */}
          <div className="grid gap-4 lg:grid-cols-12 anim-card-rise anim-stagger-3">
            <section className="sheet-card flex flex-col justify-between p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#2B1B1E]">
                    Last 7 days
                  </h2>
                  <p className="text-xs text-[#6C565A] tabular-nums">
                    Goal: {goalSettings.dailyActiveMinutesGoal} active min per day
                  </p>
                </div>
                <span className="text-xs text-[#6C565A] tabular-nums">
                  {formatShortDate(selectedChartDay)} · {selectedDayMinutes} min · {selectedDaySteps.toLocaleString()} steps
                </span>
              </div>

              <div className="mt-5 grid h-44 grid-cols-7 items-end gap-2.5">
                {last7.map((dk) => {
                  const mins = workouts
                    .filter((w) => w.date === dk)
                    .reduce((s, w) => s + w.durationMinutes, 0);
                  const pct = Math.min(100, Math.round((mins / maxBarMins) * 100));
                  const isSel = selectedChartDay === dk;
                  const metGoal = mins >= goalSettings.dailyActiveMinutesGoal;
                  return (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => setSelectedChartDay(dk)}
                      className="group flex h-full flex-col items-center justify-end gap-1.5"
                      aria-label={`${formatShortDate(dk)}: ${mins} active minutes`}
                    >
                      <span className="text-[11px] text-[#6C565A] tabular-nums">
                        {mins > 0 ? `${mins}m` : '—'}
                      </span>
                      <div
                        className={`relative flex w-full max-w-[40px] flex-1 items-end overflow-hidden rounded-xl bg-[#F5EEEC] transition-all ${
                          isSel ? 'ring-2 ring-[#A62435]/40' : ''
                        }`}
                      >
                        <div
                          className="w-full rounded-t-lg transition-all duration-500"
                          style={{
                            height: `${mins > 0 ? Math.max(pct, 10) : 0}%`,
                            backgroundColor:
                              dk === today
                                ? '#A62435'
                                : metGoal
                                  ? '#4E7A61'
                                  : '#D96B43',
                          }}
                        />
                      </div>
                      <span
                        className={`text-[11px] ${
                          dk === today || isSel
                            ? 'font-semibold text-[#A62435]'
                            : 'text-[#6C565A]'
                        }`}
                      >
                        {formatWeekdayShort(dk)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="lg:col-span-5">
              <RestTimerCard />
            </div>
          </div>

          {/* Recent sessions preview */}
          <section className="sheet-card p-5 anim-card-rise anim-stagger-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">
                Recent sessions
              </h2>
              <button
                type="button"
                onClick={() => setSection('workouts')}
                className="text-xs font-medium text-[#A62435] hover:underline whitespace-nowrap"
              >
                View all ({workouts.length})
              </button>
            </div>
            {workouts.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#6C565A]">
                No workouts logged yet. Tap Log workout above to record your first session.
              </p>
            ) : (
              <ul className="divide-y divide-[#F0E6E7]">
                {[...workouts]
                  .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
                  .slice(0, 4)
                  .map((w) => {
                    const meta = WORKOUT_META[w.type];
                    const Icon = meta.icon;
                    const vol = computeExerciseVolume(w.exercises);
                    return (
                      <li
                        key={w.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            style={{ backgroundColor: meta.pastel, color: meta.color }}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#2B1B1E]">
                              {w.title}
                            </p>
                            <p className="text-xs text-[#6C565A] tabular-nums">
                              {formatShortDate(w.date)} · {meta.label} · {w.durationMinutes} min
                              {w.distance ? ` · ${w.distance} ${goalSettings.distanceUnit}` : ''}
                              {vol > 0 ? ` · ${vol.toLocaleString()} ${goalSettings.weightUnit} volume` : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditWorkout(w)}
                          className="rounded-lg border border-[#E8DCDD] px-3 py-1.5 text-xs font-medium text-[#5A4548] hover:bg-[#F5EFEE] hover:text-[#2B1B1E]"
                        >
                          Edit
                        </button>
                      </li>
                    );
                  })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* WORKOUT LOG */}
      {section === 'workouts' && (
        <div className="space-y-4">
          <div className="sheet-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-1 rounded-lg bg-[#F3EAEB] p-1">
              {([
                ['all', 'All'],
                ['strength', 'Strength'],
                ['cardio', 'Cardio'],
                ['mindful', 'Mindful'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setGroupFilter(key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    groupFilter === key
                      ? 'bg-white text-[#2B1B1E] shadow-xs'
                      : 'text-[#6C565A] hover:text-[#2B1B1E]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C767A]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workouts..."
                className="w-full rounded-xl border border-[#E6DADB] bg-[#FBF9F7] py-2 pl-9 pr-3 text-xs text-[#2B1B1E] focus:border-[#A62435] focus:bg-white focus:outline-none"
                aria-label="Search workouts"
              />
            </div>
          </div>

          {filteredWorkouts.length === 0 ? (
            <div className="sheet-card p-10 text-center">
              <p className="font-display text-lg font-semibold text-[#2B1B1E]">
                No matching workouts
              </p>
              <p className="mt-1 text-xs text-[#6C565A]">
                Try a different filter or log a new session.
              </p>
              <button
                type="button"
                onClick={() => openNewWorkout()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#A62435] px-4 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
              >
                <Plus className="h-3.5 w-3.5" />
                Log workout
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredWorkouts.map((w) => {
                const meta = WORKOUT_META[w.type];
                const Icon = meta.icon;
                const vol = computeExerciseVolume(w.exercises);
                return (
                  <article key={w.id} className="sheet-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <span
                          className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: meta.pastel, color: meta.color }}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-semibold text-[#2B1B1E]">
                            {w.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#6C565A] tabular-nums">
                            {formatShortDate(w.date)} · {meta.label} · {w.durationMinutes} min · Effort: {EFFORT_LABELS[w.effort]}
                            {w.distance ? ` · ${w.distance} ${goalSettings.distanceUnit}` : ''}
                            {w.calories ? ` · ${w.calories} kcal` : ''}
                          </p>
                          {w.notes && (
                            <p className="mt-2 text-sm text-[#5A4548]">{w.notes}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditWorkout(w)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8DCDD] text-[#6C565A] hover:bg-[#F5EFEE] hover:text-[#2B1B1E]"
                          aria-label={`Edit ${w.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteWorkout(w.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8DCDD] text-[#6C565A] hover:bg-[#FDF4F5] hover:text-[#A62435]"
                          aria-label={`Delete ${w.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {w.exercises.length > 0 && (
                      <div className="mt-4 border-t border-[#F0E6E7] pt-3">
                        <div className="mb-2 flex items-center justify-between text-xs text-[#6C565A]">
                          <span>Exercises ({w.exercises.length})</span>
                          {vol > 0 && (
                            <span className="tabular-nums font-medium text-[#2B1B1E]">
                              Total volume: {vol.toLocaleString()} {goalSettings.weightUnit}
                            </span>
                          )}
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {w.exercises.map((ex) => (
                            <div
                              key={ex.id}
                              className="flex items-baseline justify-between gap-2 border-b border-[#F4ECEB] pb-1.5 text-xs"
                            >
                              <span className="font-medium text-[#2B1B1E]">{ex.name}</span>
                              <span className="text-[#6C565A] tabular-nums whitespace-nowrap">
                                {ex.sets
                                  .map((s) =>
                                    s.weight > 0
                                      ? `${s.reps}×${s.weight}${goalSettings.weightUnit}`
                                      : `${s.reps} reps`,
                                  )
                                  .join(', ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* WEEKLY SCHEDULE & GOALS */}
      {section === 'schedule' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <section className="sheet-card space-y-3 p-5 lg:col-span-12">
            <h2 className="font-display text-lg font-semibold">Gentle movement reminders</h2>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={state.fitnessSettings?.reminder?.enabled === true} onChange={e=>updateFitnessSettings({reminder:{enabled:e.target.checked,time:state.fitnessSettings?.reminder?.time ?? '07:00'}})}/> Enable workout reminders</label>
            <label className="block text-sm">Local reminder time <input type="time" className="ml-2 rounded-lg border p-2" value={state.fitnessSettings?.reminder?.time ?? '07:00'} onChange={e=>updateFitnessSettings({reminder:{enabled:state.fitnessSettings?.reminder?.enabled === true,time:e.target.value}})}/></label>
            <p className="text-xs text-[#6C565A]">Follows your weekly movement plan. Browser notification permission is required in Settings. Reminders work while Dear, Life is open.</p>
          </section>
          <section className="sheet-card p-5 lg:col-span-8">
            <div className="mb-4">
              <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">
                Weekly movement rhythm
              </h2>
              <p className="text-xs text-[#6C565A]">
                Tap any day to adjust your planned focus or log that day&apos;s session.
              </p>
            </div>
            <div className="divide-y divide-[#F0E6E7]">
              {plan.map((day) => {
                const dateKey = weekDates[day.dayIndex];
                const isToday = dateKey === today;
                const completed = dateKey
                  ? workouts.some((w) => w.date === dateKey)
                  : false;
                const meta =
                  day.type === 'rest' ? null : WORKOUT_META[day.type];
                const Icon = meta?.icon ?? Sparkles;

                return (
                  <div
                    key={day.dayIndex}
                    className={`flex flex-wrap items-center justify-between gap-3 py-3.5 ${
                      isToday ? 'rounded-xl bg-[#FCF5F5] px-3 -mx-3' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          completed
                            ? 'bg-[#4E7A61] text-white'
                            : isToday
                              ? 'bg-[#A62435] text-white'
                              : 'bg-[#F3EAEB] text-[#5A4548]'
                        }`}
                      >
                        {completed ? <Check className="h-4 w-4 stroke-[3]" /> : day.label}
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-semibold text-[#2B1B1E]">
                          <span>{day.focus}</span>
                          {isToday && (
                            <span className="text-[11px] font-medium text-[#A62435]">
                              · Today
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#6C565A] tabular-nums">
                          {day.label} {dateKey ? `· ${formatShortDate(dateKey)}` : ''} ·{' '}
                          {day.type === 'rest' ? 'Rest day' : `${meta?.label} · ${day.targetMinutes} min`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!completed && day.type !== 'rest' && (
                        <button
                          type="button"
                          onClick={() =>
                            openNewWorkout({
                              type: day.type as WorkoutType,
                              title: day.focus,
                              minutes: day.targetMinutes,
                              date: dateKey || today,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#A62435] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#8B1C2B] whitespace-nowrap"
                        >
                          <Icon className="h-3 w-3" />
                          Log
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingPlanDay({ ...day })}
                        className="rounded-lg border border-[#E6DADB] px-3 py-1.5 text-xs font-medium text-[#5A4548] hover:bg-[#F5EFEE] hover:text-[#2B1B1E]"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="sheet-card h-fit space-y-4 p-5 lg:col-span-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">
                Fitness goals
              </h2>
              <p className="text-xs text-[#6C565A]">
                Targets used across your movement rings and weekly chart.
              </p>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-medium text-[#5A4548]">
                Daily active minutes
                <input
                  type="number"
                  min={10}
                  max={300}
                  step={5}
                  value={goalSettings.dailyActiveMinutesGoal}
                  onChange={(e) =>
                    updateFitnessSettings({
                      dailyActiveMinutesGoal: Math.max(10, Number(e.target.value) || 45),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums text-[#2B1B1E]"
                />
              </label>

              <label className="block text-xs font-medium text-[#5A4548]">
                Daily steps goal
                <input
                  type="number"
                  min={1000}
                  max={50000}
                  step={500}
                  value={goalSettings.dailyStepsGoal}
                  onChange={(e) =>
                    updateFitnessSettings({
                      dailyStepsGoal: Math.max(1000, Number(e.target.value) || 8000),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums text-[#2B1B1E]"
                />
              </label>

              <label className="block text-xs font-medium text-[#5A4548]">
                Workouts per week
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={goalSettings.weeklyWorkoutsGoal}
                  onChange={(e) =>
                    updateFitnessSettings({
                      weeklyWorkoutsGoal: Math.max(1, Math.min(14, Number(e.target.value) || 5)),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums text-[#2B1B1E]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="mb-1 block text-xs font-medium text-[#5A4548]">
                    Weight unit
                  </span>
                  <div className="flex rounded-lg bg-[#F3EAEB] p-1">
                    {(['kg', 'lb'] as const).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => updateFitnessSettings({ weightUnit: u })}
                        className={`flex-1 rounded-md py-1.5 text-xs font-medium ${
                          goalSettings.weightUnit === u
                            ? 'bg-white text-[#2B1B1E] shadow-xs'
                            : 'text-[#6C565A]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-xs font-medium text-[#5A4548]">
                    Distance unit
                  </span>
                  <div className="flex rounded-lg bg-[#F3EAEB] p-1">
                    {(['km', 'mi'] as const).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => updateFitnessSettings({ distanceUnit: u })}
                        className={`flex-1 rounded-md py-1.5 text-xs font-medium ${
                          goalSettings.distanceUnit === u
                            ? 'bg-white text-[#2B1B1E] shadow-xs'
                            : 'text-[#6C565A]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* LOG / EDIT WORKOUT MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={draft.id ? 'Edit workout' : 'Log workout'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveWorkout} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#5A4548]" htmlFor="wo-title">
              Workout title
            </label>
            <input
              id="wo-title"
              type="text"
              value={draft.title}
              onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
              placeholder={`e.g. Morning ${WORKOUT_META[draft.type].label.toLowerCase()}`}
              className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm text-[#2B1B1E]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5A4548]" htmlFor="wo-type">
                Type
              </label>
              <select
                id="wo-type"
                value={draft.type}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, type: e.target.value as WorkoutType }))
                }
                className="w-full rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-sm text-[#2B1B1E]"
              >
                {(Object.keys(WORKOUT_META) as WorkoutType[]).map((key) => (
                  <option key={key} value={key}>
                    {WORKOUT_META[key].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5A4548]" htmlFor="wo-date">
                Date
              </label>
              <input
                id="wo-date"
                type="date"
                value={draft.date}
                onChange={(e) => setDraft((prev) => ({ ...prev, date: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums text-[#2B1B1E]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5A4548]" htmlFor="wo-duration">
                Duration (min)
              </label>
              <input
                id="wo-duration"
                type="number"
                min={1}
                max={600}
                value={draft.durationMinutes}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, durationMinutes: Number(e.target.value) }))
                }
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums text-[#2B1B1E]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {WORKOUT_META[draft.type].hasDistance && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A4548]" htmlFor="wo-dist">
                  Distance ({goalSettings.distanceUnit}, optional)
                </label>
                <input
                  id="wo-dist"
                  type="number"
                  step="0.1"
                  min={0}
                  value={draft.distance}
                  onChange={(e) => setDraft((prev) => ({ ...prev, distance: e.target.value }))}
                  placeholder="0.0"
                  className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums text-[#2B1B1E]"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5A4548]" htmlFor="wo-cal">
                Calories (optional)
              </label>
              <input
                id="wo-cal"
                type="number"
                min={0}
                value={draft.calories}
                onChange={(e) => setDraft((prev) => ({ ...prev, calories: e.target.value }))}
                placeholder="e.g. 250"
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums text-[#2B1B1E]"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#5A4548]">Effort</span>
            <div className="grid grid-cols-5 gap-1.5">
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, effort: lvl }))}
                  className={`rounded-lg border py-2 text-xs font-medium transition-colors ${
                    draft.effort === lvl
                      ? 'border-[#A62435] bg-[#A62435] text-white'
                      : 'border-[#E3D5D7] bg-white text-[#6C565A] hover:bg-[#F5EFEE]'
                  }`}
                >
                  {EFFORT_LABELS[lvl]}
                </button>
              ))}
            </div>
          </div>

          {/* Strength exercise & sets builder */}
          <div className="border-t border-[#F0E6E7] pt-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-[#5A4548]">
                Exercises &amp; sets (optional)
              </span>
              <button
                type="button"
                onClick={addExercise}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#A62435] hover:underline"
              >
                <Plus className="h-3 w-3" />
                Add exercise
              </button>
            </div>
            <div className="space-y-3">
              {draft.exercises.map((ex) => (
                <div
                  key={ex.id}
                  className="space-y-2 rounded-xl border border-[#ECE2E1] bg-[#FBF9F7] p-3"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ex.name}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          exercises: prev.exercises.map((item) =>
                            item.id === ex.id ? { ...item, name: e.target.value } : item,
                          ),
                        }))
                      }
                      placeholder="Exercise name (e.g. Goblet squat)"
                      className="flex-1 rounded-lg border border-[#E3D5D7] bg-white px-2.5 py-1.5 text-xs text-[#2B1B1E]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          exercises: prev.exercises.filter((item) => item.id !== ex.id),
                        }))
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8C767A] hover:bg-[#FDF4F5] hover:text-[#A62435]"
                      aria-label="Remove exercise"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {ex.sets.map((s, idx) => (
                      <div key={s.id} className="grid grid-cols-12 items-center gap-2 text-xs">
                        <span className="col-span-2 text-[#8C767A] tabular-nums">
                          Set {idx + 1}
                        </span>
                        <label className="col-span-4 flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            value={s.reps}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                exercises: prev.exercises.map((item) =>
                                  item.id !== ex.id
                                    ? item
                                    : {
                                        ...item,
                                        sets: item.sets.map((st) =>
                                          st.id === s.id
                                            ? { ...st, reps: Number(e.target.value) }
                                            : st,
                                        ),
                                      },
                                ),
                              }))
                            }
                            className="w-full rounded-md border border-[#E3D5D7] bg-white px-2 py-1 text-xs tabular-nums"
                          />
                          <span className="text-[#8C767A]">reps</span>
                        </label>
                        <label className="col-span-4 flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            step="0.5"
                            value={s.weight}
                            onChange={(e) =>
                              setDraft((prev) => ({
                                ...prev,
                                exercises: prev.exercises.map((item) =>
                                  item.id !== ex.id
                                    ? item
                                    : {
                                        ...item,
                                        sets: item.sets.map((st) =>
                                          st.id === s.id
                                            ? { ...st, weight: Number(e.target.value) }
                                            : st,
                                        ),
                                      },
                                ),
                              }))
                            }
                            className="w-full rounded-md border border-[#E3D5D7] bg-white px-2 py-1 text-xs tabular-nums"
                          />
                          <span className="text-[#8C767A]">{goalSettings.weightUnit}</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              exercises: prev.exercises.map((item) =>
                                item.id !== ex.id
                                  ? item
                                  : {
                                      ...item,
                                      sets: item.sets.filter((st) => st.id !== s.id),
                                    },
                              ),
                            }))
                          }
                          disabled={ex.sets.length <= 1}
                          className="col-span-2 text-right text-[11px] text-[#8C767A] hover:text-[#A62435] disabled:opacity-30"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => addSetToExercise(ex.id)}
                    className="text-[11px] font-medium text-[#A62435] hover:underline"
                  >
                    + Add set
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#5A4548]" htmlFor="wo-notes">
              Notes
            </label>
            <textarea
              id="wo-notes"
              rows={2}
              value={draft.notes}
              onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="How did your body feel today?"
              className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm text-[#2B1B1E]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-[#E3D5D7] px-4 py-2 text-xs font-medium text-[#5A4548] hover:bg-[#F5EFEE]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#A62435] px-5 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
            >
              {draft.id ? 'Save changes' : 'Save workout'}
            </button>
          </div>
        </form>
      </Modal>

      {/* EDIT WEEKLY PLAN DAY MODAL */}
      <Modal
        open={Boolean(editingPlanDay)}
        onClose={() => setEditingPlanDay(null)}
        title={editingPlanDay ? `Plan for ${editingPlanDay.label}` : 'Edit day'}
      >
        {editingPlanDay && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveFitnessPlanDay({
                ...editingPlanDay,
                focus: editingPlanDay.focus.trim() || (editingPlanDay.type === 'rest' ? 'Rest & recovery' : WORKOUT_META[editingPlanDay.type].label),
              });
              setEditingPlanDay(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-[#5A4548]" htmlFor="plan-focus">
                Focus
              </label>
              <input
                id="plan-focus"
                type="text"
                value={editingPlanDay.focus}
                onChange={(e) =>
                  setEditingPlanDay({ ...editingPlanDay, focus: e.target.value })
                }
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm text-[#2B1B1E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A4548]" htmlFor="plan-type">
                  Type
                </label>
                <select
                  id="plan-type"
                  value={editingPlanDay.type}
                  onChange={(e) =>
                    setEditingPlanDay({
                      ...editingPlanDay,
                      type: e.target.value as WorkoutType | 'rest',
                    })
                  }
                  className="w-full rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-sm text-[#2B1B1E]"
                >
                  <option value="rest">Rest &amp; recovery</option>
                  {(Object.keys(WORKOUT_META) as WorkoutType[]).map((key) => (
                    <option key={key} value={key}>
                      {WORKOUT_META[key].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#5A4548]" htmlFor="plan-mins">
                  Target min
                </label>
                <input
                  id="plan-mins"
                  type="number"
                  min={5}
                  max={240}
                  value={editingPlanDay.targetMinutes}
                  onChange={(e) =>
                    setEditingPlanDay({
                      ...editingPlanDay,
                      targetMinutes: Math.max(5, Number(e.target.value) || 30),
                    })
                  }
                  className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums text-[#2B1B1E]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingPlanDay(null)}
                className="rounded-xl border border-[#E3D5D7] px-4 py-2 text-xs font-medium text-[#5A4548] hover:bg-[#F5EFEE]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#A62435] px-5 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
              >
                Save day
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
