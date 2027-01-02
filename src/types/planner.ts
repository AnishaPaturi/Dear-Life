import type {
  HabitCompletionSourceMeta,
  HabitIntegrationRule,
  IntegrationProviderId,
  IntegrationStateSnapshot,
  ReadingFormat,
} from '../lib/integrations/types';

export type NavView =
  | 'today'
  | 'dashboard'
  | 'habits'
  | 'nutrition'
  | 'wellness'
  | 'fitness'
  | 'focus'
  | 'journal'
  | 'planner'
  | 'growth'
  | 'finance'
  | 'chapters'
  | 'sanctuary'
  | 'personal'
  | 'library' | 'goals' | 'vision' | 'balance' | 'badges'
  | 'period' | 'skincare' | 'body' | 'brain' | 'bucket' | 'homeRoutine' | 'todo'
  | 'profile'
  | 'settings';

export type TimeOfDay = 'morning' | 'day' | 'evening' | 'night';

export type WorldRoomId = 'bedroom' | 'kitchen' | 'library' | 'fitness' | 'study' | 'garden' | 'sanctuary';
export type WorldFurnitureKind = 'bed' | 'plant' | 'desk' | 'bookshelf' | 'altar' | 'treadmill' | 'island' | 'sofa' | 'lamp' | 'easel';
export type WorldCharacterStyle = {
  hair: string;
  skin: string;
  outfit: string;
  accessory: string;
  eyes: string;
  shoes: string;
};

export interface WorldCustomizationState {
  schemaVersion: 1;
  legacyMigrated: boolean;
  selectedRoom: WorldRoomId;
  characterStyle: WorldCharacterStyle;
  companionVisible: boolean;
  lampOn: boolean;
  furnitureByRoom: Partial<Record<WorldRoomId, Array<{
    id: string;
    kind: WorldFurnitureKind;
    x: number;
    y: number;
    rotation: number;
  }>>>;
  characterPositions: Partial<Record<WorldRoomId, { x: number; y: number }>>;
  roomFinishes: Partial<Record<WorldRoomId, 'lavender' | 'rose' | 'sage' | 'twilight'>>;
  roomDecor: Partial<Record<WorldRoomId, string>>;
}

export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'custom';

export interface Habit {
  id: string;
  name: string;
  category: string;
  icon: string;
  color: string;
  frequency: HabitFrequency;
  customDays?: number[]; // 0 Sun .. 6 Sat
  targetCount: number;
  reminderTime?: string; // HH:mm
  archived: boolean;
  createdAt: string;
  integrationRule?: HabitIntegrationRule;
  fitnessRule?: { metric: 'sessions' | 'minutes'; activity?: WorkoutType };
}

export interface WaterEntry {
  id: string;
  amountMl: number;
  timestamp: string;
}

export interface SleepRecord {
  date: string; // Wake date YYYY-MM-DD
  bedtimeMinutes: number; // 0..1439 minutes from midnight
  wakeMinutes: number; // 0..1439 minutes from midnight
  durationMinutes: number;
  quality: 1 | 2 | 3 | 4 | 5;
  notes: string;
  updatedAt: string;
}

export type BookStatus = 'reading' | 'completed' | 'to-read';

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl?: string;
  spineColor: string;
  status: BookStatus;
  totalPages: number;
  pagesRead: number;
  minutesRead: number;
  rating?: number;
  startedAt?: string;
  completedAt?: string;
  notes: string;
  source?: 'manual' | 'booklynn';
  providerId?: IntegrationProviderId;
  externalBookId?: string;
  isbn?: string;
  format?: ReadingFormat;
  deepLinkUrl?: string;
  progressPct?: number;
  audioProgressPct?: number;
  audioDurationMinutes?: number;
  lastSyncedAt?: string;
}

export type FocusMode = 'focus' | 'short-break' | 'long-break';

export interface ActiveFocusTimer {
  id: string;
  mode: FocusMode;
  category: string;
  durationMs: number;
  startedAt: number; // epoch ms when running segment started
  accumulatedMs: number; // ms completed before current running segment
  isRunning: boolean;
}

export interface FocusSession {
  id: string;
  mode: FocusMode;
  category: string;
  durationMinutes: number;
  completedAt: string; // ISO
  date: string; // YYYY-MM-DD local
}

export type MoodLevel = 1 | 2 | 3 | 4 | 5;

export interface MoodRecord {
  date: string;
  mood: MoodLevel;
  energy: number; // 1..10
  note: string;
  updatedAt: string;
}

export type JournalType = 'daily' | 'gratitude' | 'morning' | 'evening' | 'prompt';

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  type: JournalType;
  title: string;
  content: string;
  promptUsed?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  source?: 'manual' | 'integration';
  providerId?: IntegrationProviderId;
  externalRecordId?: string;
  bookTitle?: string;
  bookAuthor?: string;
  pageRef?: string;
  chapterRef?: string;
}

export interface JournalDraft {
  key: string; // date + type or entry id
  type: JournalType;
  title: string;
  content: string;
  tags: string[];
  updatedAt: string;
}

export type TaskPriority = 'low' | 'medium' | 'high';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  category: string;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  scheduledTime?: string; // HH:mm
  durationMinutes?: number;
  recurring: 'none' | 'daily' | 'weekly' | 'monthly';
  subtasks: Subtask[];
  completed: boolean;
  completedAt?: string;
  archived: boolean;
  order: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startMinutes: number; // 0..1439
  endMinutes: number; // 0..1440
  allDay: boolean;
  category: string;
  color: string;
  recurring: 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';
  notes: string;
  source?: 'manual' | 'integration';
  providerId?: IntegrationProviderId;
  externalRecordId?: string;
  activityType?: 'reading' | 'audiobook' | 'milestone';
}

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt?: string;
}

export type GoalHorizon = 'short-term' | 'long-term';

export interface Goal {
  id: string;
  title: string;
  category: string;
  horizon: GoalHorizon;
  targetDate: string;
  notes: string;
  progressMode: 'manual' | 'milestones' | 'habits' | 'tasks' | 'reading';
  manualProgress: number; // 0..100
  linkedHabitIds: string[];
  linkedTaskIds: string[];
  milestones: Milestone[];
  completed: boolean;
  archived: boolean;
  createdAt: string;
  readingMetric?:
    | 'daily_minutes'
    | 'daily_pages'
    | 'weekly_minutes'
    | 'monthly_books'
    | 'annual_books'
    | 'audiobook_minutes';
  readingTarget?: number;
  includeAudiobooks?: boolean;
}

export type VisionItemType = 'image' | 'quote' | 'text' | 'aspiration';

export interface VisionItem {
  id: string;
  type: VisionItemType;
  title: string;
  content: string; // text or image data URL
  linkedGoalId?: string;
  accentColor: string;
  colSpan: 1 | 2;
  order: number;
}

export interface LifeCategory {
  id: string;
  name: string;
  color: string;
  satisfaction: number; // 1..10 self-reported
  goal: string;
  reflection: string;
  linkedTags: string[];
}

export interface LifeSnapshot {
  id: string;
  date: string;
  scores: Record<string, number>;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: 'habits' | 'focus' | 'reading' | 'wellness' | 'journal' | 'goals';
  icon: string;
}

export type WidgetId =
  | 'overview'
  | 'habits'
  | 'garden'
  | 'water'
  | 'sleep'
  | 'fitness'
  | 'reading'
  | 'focus'
  | 'mood'
  | 'tasks'
  | 'events'
  | 'journal'
  | 'bookshelf'
  | 'goals'
  | 'finance'
  | 'balance'
  | 'consistency';

export interface DashboardWidgetConfig {
  id: WidgetId;
  label: string;
  visible: boolean;
}

export interface PlannerSettings {
  dailyVisits?: Record<string, true>;
  displayName: string;
  waterGoalMl: number;
  servingSizeMl: number;
  waterUnit: 'ml' | 'L';
  sleepGoalHours: number;
  focusDailyMinutes: number;
  focusDefaultMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  readingGoalBooks: number;
  reminders: {
    habits: boolean;
    tasks: boolean;
    events: boolean;
    hydration: boolean;
    focus: boolean;
    reflection: boolean;
  };
  environmentOverride: 'auto' | TimeOfDay;
  theme?: 'day' | 'night';
  seasonOverride?: 'auto' | 'winter' | 'spring' | 'summer' | 'autumn';
  /** Explicit opt-in for Fitness widget data on this account. */
  fitnessWidgetEnabled?: boolean;
  /** User choice: manage books directly inside Dear, Life or sync via Booklynn. */
  readingSource?: 'local' | 'booklynn';
}

export interface PendingMutation {
  id: string;
  entity: string;
  action: 'save' | 'delete';
  timestamp: string;
  summary: string;
}

export type WorkoutType =
  | 'strength'
  | 'run'
  | 'walk'
  | 'yoga'
  | 'cycling'
  | 'hiit'
  | 'stretch'
  | 'swim';

export interface ExerciseSet {
  id: string;
  reps: number;
  weight: number;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: ExerciseSet[];
}

export interface WorkoutSession {
  id: string;
  title: string;
  type: WorkoutType;
  date: string; // YYYY-MM-DD local
  durationMinutes: number;
  distance?: number; // km or mi depending on unit
  calories?: number;
  effort: 1 | 2 | 3 | 4 | 5;
  notes: string;
  exercises: WorkoutExercise[];
  createdAt: string;
}

export interface FitnessPlanDay {
  dayIndex: number; // 0 Mon .. 6 Sun
  label: string;
  focus: string;
  type: WorkoutType | 'rest';
  targetMinutes: number;
}

export interface FitnessPreferences {
  experience: 'beginner' | 'intermediate' | 'advanced';
  activities: WorkoutType[];
  equipment: 'none' | 'basic' | 'gym';
  trainingDays: number[];
  sessionMinutes: number;
}

export interface FitnessSettings {
  reminder?: { enabled: boolean; time: string };
  preferences?: FitnessPreferences;
  dailyActiveMinutesGoal: number;
  dailyStepsGoal: number;
  weeklyWorkoutsGoal: number;
  weightUnit: 'kg' | 'lb';
  distanceUnit: 'km' | 'mi';
}

export type FinanceTxType = 'expense' | 'income';

export type FinanceCategory =
  | 'Bills'
  | 'Food & Drink'
  | 'Shopping'
  | 'Subscriptions'
  | 'Transport'
  | 'Health'
  | 'Leisure'
  | 'Savings'
  | 'Salary'
  | 'Other';

export interface FinanceTransaction {
  id: string;
  title: string;
  amount: number;
  type: FinanceTxType;
  category: FinanceCategory;
  date: string; // YYYY-MM-DD local
  notes: string;
  recurring?: 'none' | 'monthly';
  createdAt: string;
}

export interface FinanceBudget {
  id: string;
  category: FinanceCategory;
  limit: number;
  color: string;
}

export interface FinanceSavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  color: string;
  deadline?: string;
}

export interface FinanceSettings {
  currency: string; // ISO 4217 e.g. 'INR', 'USD', 'EUR', 'GBP'
  monthlyBudget: number;
  notes?: string;
}

export interface MedicationRecord {
  id: string;
  name: string;
  dose: string;
  time: string;
  active: boolean;
  takenDates: string[];
}

export interface SanctuaryState {
  devotionalDates: string[];
  medication: MedicationRecord[];
}

export interface PersonalLifeItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface MemoryItem {
  id: string;
  title: string;
  note: string;
  date: string;
}

export interface PersonalLifeState {
  amDates: string[];
  pmDates: string[];
  bucket: PersonalLifeItem[];
  memories: MemoryItem[];
}

export interface PlannerState {
  version: number;
  habits: Habit[];
  habitLogs: Record<string, Record<string, number>>; // date -> habitId -> count
  waterLogs: Record<string, WaterEntry[]>; // date -> entries
  sleepLogs: Record<string, SleepRecord>; // wake date -> record
  books: Book[];
  focusSessions: FocusSession[];
  activeTimer: ActiveFocusTimer | null;
  moodLogs: Record<string, MoodRecord>; // date -> record
  journalEntries: JournalEntry[];
  journalDrafts: Record<string, JournalDraft>;
  tasks: Task[];
  events: CalendarEvent[];
  goals: Goal[];
  visionItems: VisionItem[];
  lifeCategories: LifeCategory[];
  lifeSnapshots: LifeSnapshot[];
  achievementsUnlocked: Record<string, string>; // id -> ISO date unlocked
  dashboardLayout: DashboardWidgetConfig[];
  settings: PlannerSettings;
  workouts?: WorkoutSession[];
  stepLogs?: Record<string, number>; // date -> steps
  fitnessPlan?: FitnessPlanDay[];
  fitnessSettings?: FitnessSettings;
  financeTransactions?: FinanceTransaction[];
  financeBudgets?: FinanceBudget[];
  financeSavingsGoals?: FinanceSavingsGoal[];
  financeSettings?: FinanceSettings;
  habitCompletionSources?: Record<string, Record<string, HabitCompletionSourceMeta>>;
  integrationState?: IntegrationStateSnapshot;
  sanctuaryState?: SanctuaryState;
  personalLifeState?: PersonalLifeState;
  worldState?: WorldCustomizationState;
  pendingSync: PendingMutation[];
  lastSyncedAt: string | null;
}
