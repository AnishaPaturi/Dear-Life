import { dueFitnessReminder } from './lib/fitnessReminders';
import { sendConfirmedLocalNotification, getNotificationPermission, usesNativeNotifications, reconcileNativeReminders } from './utils/notifications';
import { clearWidgetSnapshot, publishWidgetSnapshot, fitnessWidgetMetrics } from './platform/widgets/widgetBridge';
import { listRecoveryCopies, type ArchivedMutation } from './store/idb';
import { inspectSyncConflicts, keepReviewedLocal } from './lib/sync';
import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  BookHeart,
  BookOpen,
  CalendarDays,
  Cloud,
  CloudOff,
  Compass,
  Droplets,
  Dumbbell,
  Flower2,
  Home,
  Link2,
  Loader2,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
  Timer,
  UserRound,
  Utensils,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { AuthView } from './components/auth/AuthView';
import { PWAInstallButton } from './components/pwa/PWAInstallButton';
import { PWAUpdateBanner } from './components/pwa/PWAUpdateBanner';
import { Modal } from './components/shared/Modal';
import { AuthProvider, useAuth } from './store/AuthContext';
import { PlannerProvider, usePlanner } from './store/PlannerContext';
import { NutritionProvider } from './modules/nutrition/NutritionContext';
import { NavView } from './types/planner';
import { toLocalDateKey } from './utils/dates';
import type { GrowthTab } from './components/views/GrowthView';
import type { SettingsTab } from './components/views/SettingsView';

const TodayDashboard = lazy(() =>
  import('./components/views/TodayDashboard').then((m) => ({ default: m.TodayDashboard })),
);
const HabitsView = lazy(() =>
  import('./components/views/HabitsView').then((m) => ({ default: m.HabitsView })),
);
const KittyBitesView = lazy(() =>
  import('./components/views/KittyBitesView').then((m) => ({ default: m.KittyBitesView })),
);
const WellnessView = lazy(() =>
  import('./components/views/WellnessView').then((m) => ({ default: m.WellnessView })),
);
const FitnessView = lazy(() =>
  import('./components/views/FitnessView').then((m) => ({ default: m.FitnessView })),
);
const FocusView = lazy(() =>
  import('./components/views/FocusView').then((m) => ({ default: m.FocusView })),
);
const JournalView = lazy(() =>
  import('./components/views/JournalView').then((m) => ({ default: m.JournalView })),
);
const PlannerView = lazy(() =>
  import('./components/views/PlannerView').then((m) => ({ default: m.PlannerView })),
);
const GrowthView = lazy(() =>
  import('./components/views/GrowthView').then((m) => ({ default: m.GrowthView })),
);
const FinanceView = lazy(() =>
  import('./components/views/FinanceView').then((m) => ({ default: m.FinanceView })),
);
const OriginalChaptersView = lazy(() =>
  import('./components/views/OriginalChaptersView').then((m) => ({ default: m.OriginalChaptersView })),
);
const SettingsView = lazy(() =>
  import('./components/views/SettingsView').then((m) => ({ default: m.SettingsView })),
);

const growthPages = {library:'bookshelf',goals:'goals',vision:'vision',balance:'balance',badges:'badges'} as const;
const chapterPages = {period:'period',skincare:'skincare',body:'body',brain:'brain',bucket:'bucket',homeRoutine:'home'} as const;
const NAV_ITEMS: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'habits', label: 'Habits', icon: Flower2 },
  { id: 'nutrition', label: 'Nourishment', icon: Utensils },
  { id: 'wellness', label: 'Wellness', icon: Droplets },
  { id: 'fitness', label: 'Fitness', icon: Dumbbell },
  { id: 'focus', label: 'Focus', icon: Timer },
  { id: 'journal', label: 'Journal', icon: BookHeart },
  { id: 'planner', label: 'Planner', icon: CalendarDays },
  { id: 'todo', label: 'To-Do List', icon: CalendarDays },
  { id: 'library', label: 'Library', icon: BookOpen },
  { id: 'goals', label: 'Goals', icon: Compass },
  { id: 'vision', label: 'Vision Board', icon: Compass },
  { id: 'balance', label: 'Life Balance', icon: Compass },
  { id: 'badges', label: 'Badges', icon: Compass },
  { id: 'period', label: 'Period Tracker', icon: CalendarDays },
  { id: 'skincare', label: 'Skincare', icon: Flower2 },
  { id: 'body', label: 'Body Tracker', icon: UserRound },
  { id: 'finance', label: 'Finance', icon: Wallet },
  { id: 'brain', label: 'Brain Dump', icon: BookHeart },
  { id: 'bucket', label: 'Bucket List', icon: Compass },
  { id: 'homeRoutine', label: 'Home Routine', icon: Home },
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const ViewSkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse">
    <div className="h-44 rounded-2xl bg-[#EFE6E7]" />
    <div className="grid gap-4 md:grid-cols-3">
      <div className="h-36 rounded-2xl bg-[#F3EAEB]" />
      <div className="h-36 rounded-2xl bg-[#F3EAEB]" />
      <div className="h-36 rounded-2xl bg-[#F3EAEB]" />
    </div>
  </div>
);

const BrandMark: React.FC = () => (<img src="/logo.png" className="h-8 w-8 shrink-0 object-contain" alt="" aria-hidden="true" />);

const AppShell: React.FC = () => {
  const { user, configured, signOut } = useAuth();
  const {
    state,
    ready,
    isOnline,
    syncSnapshot,
    syncNow,
    updateSettings,
    toasts,
    dismissToast,
    saveTask,
    addWater,
    saveHabit,
  } = usePlanner();
  const [view, setView] = useState<NavView>('today');
  const [growthTab, setGrowthTab] = useState<GrowthTab>('bookshelf');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [moreOpen, setMoreOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickKind, setQuickKind] = useState<'task' | 'habit'>('task');
  const [quickText, setQuickText] = useState('');
  const [conflictOpen, setConflictOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [archiveError, setArchiveError] = useState('');
  const [archive, setArchive] = useState<ArchivedMutation[]>([]);
  const openArchive = async () => {
    if (!user) return;
    setMoreOpen(false);
    setConflictOpen(false);
    setArchiveOpen(true);
    setArchive([]);
    setArchiveError('');
    setArchiveBusy(true);
    try { setArchive(await listRecoveryCopies(user.id)); }
    catch { setArchiveError('Unable to read recovery copies on this device.'); }
    finally { setArchiveBusy(false); }
  };
  const [conflictBusy, setConflictBusy] = useState(false);
  const [conflictError, setConflictError] = useState('');
  const [conflicts, setConflicts] = useState<Awaited<ReturnType<typeof inspectSyncConflicts>>>([]);
  const reviewConflicts = async () => {
    if (!user) return;
    setConflictOpen(true);
    setConflictBusy(true);
    setConflictError('');
    setConflicts([]);
    try { setConflicts(await inspectSyncConflicts(user.id)); }
    catch (error) { setConflictError(error instanceof Error ? error.message : 'Unable to inspect conflicts'); }
    finally { setConflictBusy(false); }
  };

  const isNight = state.settings.theme === 'night';
  const [visitDate, setVisitDate] = useState(() => toLocalDateKey(new Date()));
  const [visitVisible, setVisitVisible] = useState(() => document.visibilityState === 'visible');
  useEffect(() => {
    const refresh = () => { setVisitDate(toLocalDateKey(new Date())); setVisitVisible(document.visibilityState === 'visible'); };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  useEffect(() => {
    if (!ready || !user || !visitVisible || state.settings.dailyVisits?.[visitDate]) return;
    updateSettings({ dailyVisits: { ...state.settings.dailyVisits, [visitDate]: true } });
  }, [ready, user?.id, visitDate, visitVisible, state.settings.dailyVisits, updateSettings]);
  const visitDays = Object.keys(state.settings.dailyVisits ?? {}).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= visitDate).sort();
  const previousDay = (key: string) => { const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate()-1); return toLocalDateKey(d); };
  const visited = new Set(visitDays);
  let currentStreak = 0;
  for (let day = visited.has(visitDate) ? visitDate : previousDay(visitDate); visited.has(day); day = previousDay(day)) currentStreak++;
  let longestStreak = 0, run = 0, prior = '';
  for (const day of visitDays) { run = previousDay(day) === prior ? run+1 : 1; longestStreak = Math.max(longestStreak,run); prior=day; }


  // Handle PWA launcher shortcut URLs (/?view=journal, etc.)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get('view') as NavView | null;
    if (v && NAV_ITEMS.some((item) => item.id === v)) {
      setView(v);
    }
  }, []);

  const navigate = (next: NavView, subTab?: string) => {
    if (next === 'growth' && subTab) {
      setGrowthTab(subTab as GrowthTab);
    }
    if (next === 'settings') {
      setSettingsTab((subTab as SettingsTab) || 'general');
    }
    setView(next === 'growth' ? ({bookshelf:'library',goals:'goals',vision:'vision',balance:'balance',badges:'badges'} as const)[(subTab as GrowthTab) || 'bookshelf'] ?? 'library' : next);
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleTheme = () => {
    updateSettings({ theme: isNight ? 'day' : 'night' });
  };

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    if (quickKind === 'task') {
      saveTask({
        title: quickText.trim(),
        notes: '',
        category: 'Personal',
        priority: 'medium',
        dueDate: toLocalDateKey(),
        recurring: 'none',
        subtasks: [],
        completed: false,
      });
    } else {
      saveHabit({
        name: quickText.trim(),
        category: 'Calm',
        icon: 'sparkles',
        color: '#9E1B24',
        frequency: 'daily',
        targetCount: 1,
      });
    }
    setQuickText('');
    setQuickOpen(false);
  };

  const currentNav = NAV_ITEMS.find((i) => i.id === view) ?? NAV_ITEMS[0];

  const syncLabel = !configured
    ? 'Local only'
    : !isOnline
      ? `Offline (${syncSnapshot.pendingCount})`
      : syncSnapshot.status === 'syncing'
        ? 'Syncing…'
        : syncSnapshot.status === 'error'
          ? 'Sync error'
          : syncSnapshot.pendingCount > 0
            ? `Pending (${syncSnapshot.pendingCount})`
            : 'Synced';

  return (
    <div className="dl-shell flex min-h-[100dvh] bg-[#FDFBF9] text-[#3A1518]">
      {/* Desktop Sidebar */}
      <aside className="dl-sidebar hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[240px] lg:flex-col lg:border-r lg:border-[#EED8D9] lg:bg-white">
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-[#F3E4E5]">
          <BrandMark />
          <span className="font-display text-xl font-semibold tracking-tight whitespace-nowrap">
            Dear, Life
          </span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? isNight
                      ? 'bg-[#414363] text-[#E0D5FF]'
                      : 'bg-[#F9ECEB] text-[#9E1B24]'
                    : isNight
                      ? 'text-[#C1BDDB] hover:bg-[#303250] hover:text-[#F3EFFF]'
                      : 'text-[#6C4B4F] hover:bg-[#FDF4F5] hover:text-[#3A1518]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-[#F3E4E5] p-4">
          {user && <button type="button" onClick={() => void openArchive()} className="flex w-full items-center gap-3 rounded-xl border p-3 text-left">Recovery archive</button>}
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={() => setQuickOpen(true)}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#9E1B24] text-sm font-medium text-white transition-colors hover:bg-[#7A1219]"
          >
            <Plus className="h-4 w-4" />
            Quick add
          </button>
          {configured && user && (
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium opacity-75 hover:opacity-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[240px]">
        {/* Mobile Top Bar (compact 52px + safe area) */}
        <header className="dl-mobile-header sticky top-0 z-30 flex items-center justify-between border-b border-[#EED8D9] bg-white/95 px-4 py-2.5 backdrop-blur-md pt-safe lg:hidden">
          <button type="button" onClick={() => setMoreOpen(true)} aria-label="Open menu" className="flex h-10 w-10 shrink-0 items-center justify-center"><Menu className="h-5 w-5" /></button>
          <button
            type="button"
            onClick={() => navigate('today')}
            className="flex items-center gap-2 whitespace-nowrap"
          >
            <BrandMark />
            <span className="font-display text-lg font-semibold">Dear, Life</span>
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFB8BA]/60"
              aria-label={isNight ? 'Switch to Day theme' : 'Switch to Night theme'}
            >
              {isNight ? <Sun className="h-4 w-4 text-[#E6C47F]" /> : <Moon className="h-4 w-4 text-[#7A1219]" />}
            </button>
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#9E1B24] text-white"
              aria-label="Quick add"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Desktop Subtle Top Bar */}
        <header className="dl-desktop-header hidden lg:sticky lg:top-0 lg:z-20 lg:flex lg:h-16 lg:items-center lg:justify-between lg:border-b lg:border-[#EED8D9] lg:bg-[#FDFBF9]/92 lg:px-8 lg:backdrop-blur-md">
          <h2 className="font-display text-lg font-semibold whitespace-nowrap">
            {currentNav.label}
          </h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => (configured ? void syncNow() : navigate('settings'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFB8BA]/70 px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap hover:border-[#9E1B24]"
              title={syncSnapshot.lastError ?? (syncSnapshot.lastSyncedAt ? `Last synced ${new Date(syncSnapshot.lastSyncedAt).toLocaleTimeString()}` : 'Click to inspect sync settings')}
            >
              {syncSnapshot.status === 'syncing' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9E1B24]" />
              ) : !isOnline || syncSnapshot.status === 'error' ? (
                <CloudOff className="h-3.5 w-3.5 text-[#C8323B]" />
              ) : (
                <Cloud className="h-3.5 w-3.5 text-[#5B7334]" />
              )}
              <span>{syncLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('settings', 'connected_apps')}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFB8BA]/70 hover:border-[#9E1B24]"
              aria-label="Connected Apps"
              title="Connected Apps"
            >
              <Link2 className="h-4 w-4 text-[#7A1219]" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFB8BA]/70 hover:border-[#9E1B24]"
              aria-label={isNight ? 'Switch to Day theme' : 'Switch to Night theme'}
              title={isNight ? 'Midnight village theme active' : 'Warm Paper Day theme active'}
            >
              {isNight ? <Sun className="h-4 w-4 text-[#E6C47F]" /> : <Moon className="h-4 w-4 text-[#7A1219]" />}
            </button>
            <button
              type="button"
              onClick={() => addWater(state.settings.servingSizeMl)}
              className="text-xs font-medium opacity-80 hover:opacity-100 whitespace-nowrap tabular-nums"
            >
              + {state.settings.servingSizeMl} ml water
            </button>
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#9E1B24] px-4 py-2 text-xs font-medium text-white hover:bg-[#7A1219] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Quick add
            </button>
          </div>
        </header>

        {/* Viewport */}
        <main className="mx-auto w-full min-w-0 max-w-[1200px] flex-1 px-3 min-[380px]:px-4 py-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:py-7 lg:pb-10">
          {!ready ? (
            <ViewSkeleton />
          ) : (
            <Suspense fallback={<ViewSkeleton />}>
              <div key={view} className="anim-fade-up">
                {view === 'today' && <TodayDashboard onNavigate={navigate} />}
                {view === 'habits' && <HabitsView />}
                {view === 'nutrition' && <KittyBitesView />}
                {view === 'wellness' && <WellnessView />}
                {view === 'fitness' && <FitnessView />}
                {view === 'focus' && <FocusView />}
                {view === 'journal' && <JournalView />}
                {view === 'planner' && <PlannerView />}
                {view === 'growth' && (
                  <GrowthView
                    initialTab={growthTab}
                    onOpenConnectedApps={() => navigate('settings', 'connected_apps')}
                  />
                )}
                {view in growthPages && <GrowthView standalone initialTab={growthPages[view as keyof typeof growthPages]} onOpenConnectedApps={() => navigate('settings','connected_apps')} />}
                {view in chapterPages && <OriginalChaptersView key={view} standalone={chapterPages[view as keyof typeof chapterPages]} />}
                {view === 'todo' && <PlannerView key="todo" tasksOnly />}
                {view === 'finance' && <FinanceView />}
                {view === 'chapters' && <OriginalChaptersView />}
                {view === 'profile' && (
                  <div className="dl-village-profile space-y-5">
                    <section className="sheet-card space-y-3 p-6 text-center">
                      <div className="dl-profile-avatar mx-auto flex h-20 w-20 items-center justify-center rounded-full"><UserRound className="h-10 w-10" aria-hidden="true" /></div>
                      <h1 className="font-display text-3xl">{state.settings.displayName || 'My Profile'}</h1>
                      <p className="break-all text-sm opacity-80">{user?.email ?? 'Local profile'}</p>
                      <button type="button" className="rounded-xl border px-4 py-3 text-sm" onClick={() => navigate('settings')}>Edit profile and daily targets</button>
                    </section>
                    <section className="sheet-card space-y-3 p-5">
                      <h2 className="font-display text-xl">Daily activity</h2>
                      <p className="text-xs opacity-75">One active day per signed-in visit. Tracking starts with this update.</p>
                      <div className="grid grid-cols-3 gap-2">
                        {[[currentStreak,'Current streak'],[longestStreak,'Longest streak'],[visitDays.length,'Active days']].map(([value,label]) => <div key={label} className="rounded-xl border p-2 text-center"><p className="text-2xl font-semibold">{value}</p><p className="text-xs opacity-75">{label}</p></div>)}
                      </div>
                      <p className="text-xs font-medium">Last 28 days</p>
                      <div className="grid grid-cols-7 gap-2">
                        {Array.from({length:28},(_,i)=>{const d=new Date(visitDate+'T12:00:00');d.setDate(d.getDate()-27+i);const key=toLocalDateKey(d);return <div key={key} title={key+(visited.has(key)?' · Active':' · No visit')} aria-label={key+(visited.has(key)?' active':' no visit')} className={'rounded-lg border p-2 text-center text-xs '+(visited.has(key)?'bg-[#8970bc] text-white':'opacity-60')}>{d.getDate()}</div>;})}
                      </div>
                    </section>
                    <section className="sheet-card space-y-3 p-5">
                      <h2 className="font-display text-xl">My life at a glance</h2>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border p-3"><p className="text-xs opacity-75">Active habits</p><p className="text-2xl font-semibold">{state.habits.filter(h => !h.archived).length}</p></div>
                        <div className="rounded-xl border p-3"><p className="text-xs opacity-75">Workout records</p><p className="text-2xl font-semibold">{(state.workouts ?? []).length}</p></div>
                      </div>
                      {NAV_ITEMS.filter(item => ['habits','fitness','wellness','journal','library','goals','badges','planner','nutrition','finance'].includes(item.id)).map(({id,label,icon: Icon}) => <button key={id} type="button" onClick={() => navigate(id)} className="flex w-full items-center gap-3 rounded-xl border p-3 text-left"><Icon className="h-5 w-5"/>{label}</button>)}
                    </section>
                    {configured && user && <button type="button" className="w-full rounded-xl border p-3 text-left" onClick={() => void signOut()}>Sign out</button>}
                  </div>
                )}
                {view === 'settings' && (
                  <SettingsView
                    initialTab={settingsTab}
                    onOpenLibrary={() => navigate('growth', 'bookshelf')}
                  />
                )}
              </div>
            </Suspense>
          )}
        </main>
      </div>

      <nav className="dl-bottom-nav fixed bottom-0 left-0 right-0 z-30 grid grid-cols-6 border-t border-[#EED8D9] bg-white/95 pb-safe backdrop-blur-md lg:hidden" aria-label="Mobile navigation">
        {([{ id: 'today', label: 'Home', icon: Home }, { id: 'fitness', label: 'Fitness', icon: Dumbbell }, { id: 'finance', label: 'Finance', icon: Wallet }, { id: 'nutrition', label: 'Food', icon: Utensils }] as const).map(({id,label,icon: Icon}) => (
          <button key={id} type="button" onClick={() => navigate(id)} aria-current={view === id ? 'page' : undefined} className={`flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${view === id ? 'text-[#9E1B24] bg-[#F9ECEB]' : 'text-[#8C6A6D]'}`}><Icon className="h-5 w-5"/><span>{label}</span></button>
        ))}
        <button type="button" onClick={() => navigate('profile')} aria-current={view === 'profile' ? 'page' : undefined} className="flex min-h-[54px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium"><UserRound className="h-5 w-5" /><span>Profile</span></button>
        <button type="button" onClick={() => navigate('settings')} aria-current={view === 'settings' ? 'page' : undefined} className={`flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${view === 'settings' ? 'text-[#9E1B24] bg-[#F9ECEB]' : 'text-[#8C6A6D]'}`}><Settings className="h-5 w-5"/><span>Settings</span></button>
      </nav>
      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="Explore Dear, Life">
        <div className="dl-more-menu max-h-[60dvh] space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({id,label,icon: Icon}) => (
            <button key={id} type="button" onClick={() => navigate(id)} aria-current={view === id ? 'page' : undefined} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${view === id ? 'border-[#DFB8BA] bg-[#F9ECEB] text-[#9E1B24]' : 'border-[#EED8D9]'}`}><Icon className="h-5 w-5"/><span>{id === 'today' ? 'Home' : label}</span></button>
          ))}
          <button type="button" onClick={() => navigate('settings','connected_apps')} className="flex w-full items-center gap-3 rounded-xl border p-3 text-left"><Link2 className="h-5 w-5"/>Connected Apps</button>
          <button type="button" onClick={() => configured ? void syncNow() : navigate('settings')} className="flex w-full items-center gap-3 rounded-xl border p-3 text-left"><Cloud className="h-5 w-5"/>{syncLabel}</button>
          <PWAInstallButton compact />
        </div>
      </Modal>

      {/* Quick Add Modal */}
      <Modal open={quickOpen} onClose={() => setQuickOpen(false)} title="Quick add">
        <form onSubmit={handleQuickCreate} className="space-y-4">
          <div className="flex gap-1 rounded-lg bg-[#F9ECEB] p-1">
            {(['task', 'habit'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setQuickKind(k)}
                className={`flex-1 rounded-md py-1.5 text-xs font-medium capitalize ${
                  quickKind === k ? 'bg-white text-[#3A1518] shadow-xs' : 'text-[#8C6A6D]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder={quickKind === 'task' ? 'What needs doing today?' : 'What small habit do you want to grow?'}
            className="w-full rounded-lg border border-[#DFB8BA] px-3 py-2.5 text-sm text-[#3A1518]"
            autoFocus
            required
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                addWater(state.settings.servingSizeMl);
                setQuickOpen(false);
              }}
              className="text-xs font-medium text-[#9E1B24] hover:underline"
            >
              Or log +{state.settings.servingSizeMl} ml water
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#9E1B24] px-5 py-2 text-sm font-medium text-white hover:bg-[#7A1219]"
            >
              Add {quickKind}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={archiveOpen} onClose={() => { setArchiveOpen(false); setArchive([]); }} title="Recovery archive">
        <div className="max-h-[60dvh] space-y-3 overflow-y-auto text-sm">
          <p>Recovery copies are stored only on this device. Export a copy before clearing app data. Exports may contain private information.</p>
          {archiveBusy && <p role="status">Loading recovery copies…</p>}
          {archiveError && <p role="alert">{archiveError}</p>}
          {!archiveBusy && !archiveError && archive.length === 0 && <p>No archived edits on this device.</p>}
          {archive.filter(a => a.userId === user?.id).map(a => (
            <section key={a.id} className="min-w-0 space-y-2 rounded-xl border p-3">
              <h3 className="break-all font-semibold">{a.recordKey}</h3>
              <p>{new Date(a.archivedAt).toLocaleString()} · {a.action}</p>
              <details><summary>View saved data</summary><pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(a.payload, null, 2)}</pre></details>
              <button type="button" className="rounded-lg border px-3 py-2" onClick={() => {
                const url = URL.createObjectURL(new Blob([JSON.stringify(a, null, 2)], {type:'application/json'}));
                const link = document.createElement('a');
                link.href = url;
                link.download = 'dear-life-recovery-' + Date.now() + '.json';
                document.body.appendChild(link);
                link.click();
                link.remove();
                window.setTimeout(() => URL.revokeObjectURL(url), 30000);
              }}>Export recovery copy</button>
            </section>
          ))}
        </div>
      </Modal>

      <Modal open={conflictOpen} onClose={() => setConflictOpen(false)} title="Review synchronization conflicts">
        <div className="space-y-3 text-sm">
          <p>Review both versions before making changes. This screen does not overwrite or delete records.</p>
          {conflictBusy && <p role="status">Loading versions…</p>}
          {conflictError && <p role="alert">{conflictError}</p>}
          {!conflictBusy && !conflictError && conflicts.length === 0 && <p>No recorded conflicts found.</p>}
          {conflicts.map(c => (
            <section key={c.recordKey} className="min-w-0 space-y-2 rounded-xl border p-3">
              <h3 className="break-all font-semibold">{c.recordKey}</h3>
              <p>{c.reason}</p>
              {c.cloudExists && c.action === 'upsert' && <button type="button" disabled={conflictBusy} className="rounded-lg border px-3 py-2" onClick={async () => {
                if (!user || !window.confirm('Keep the reviewed local version instead of the conflicting cloud version?')) return;
                setConflictBusy(true);
                setConflictError('');
                try {
                  const ok = await keepReviewedLocal(user.id, c);
                  if (!ok) throw new Error('Synchronization still pending. Refresh comparison before retrying.');
                  await reviewConflicts();
                } catch (error) { setConflictError(error instanceof Error ? error.message : 'Recovery failed'); }
                finally { setConflictBusy(false); }
              }}>Keep local version</button>}
              {c.conflictingPaths.length > 0 && <p className="break-all">Conflicting fields: {c.conflictingPaths.join(', ')}</p>}
              <div className="grid min-w-0 gap-2 md:grid-cols-2">
                <div className="min-w-0"><h4 className="font-semibold">Local version</h4><pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded border p-2 text-xs">{c.action === 'delete' ? 'Pending deletion' : JSON.stringify(c.local, null, 2)}</pre></div>
                <div className="min-w-0"><h4 className="font-semibold">Cloud version</h4><pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded border p-2 text-xs">{c.cloudExists ? JSON.stringify(c.cloud, null, 2) : 'Record absent'}</pre></div>
              </div>
            </section>
          ))}
          {user && <button type="button" onClick={() => void openArchive()} className="rounded-lg border px-3 py-2">Recovery archive</button>}
          <button type="button" disabled={conflictBusy} onClick={() => void reviewConflicts()} className="rounded-lg border px-3 py-2">Refresh comparison</button>
        </div>
      </Modal>

      {/* Conflict notice: never discard queued edits from the UI. */}
      {isOnline && syncSnapshot.status === 'error' && syncSnapshot.lastError?.startsWith('Sync conflict:') && (
        <div role="alert" className="fixed bottom-24 left-4 right-4 z-40 mx-auto max-w-sm rounded-xl border border-[#DFB8BA] bg-[#3A1518] p-4 text-white shadow-lg lg:bottom-5 lg:left-64 lg:right-auto">
          <p className="text-sm font-semibold">Sync conflict — changes retained</p>
          <p className="mt-1 text-xs">Your pending changes are saved on this device. Avoid signing out or clearing app data until the conflict is resolved.</p>
          <p className="mt-2 text-xs">{syncSnapshot.lastError}</p>
          <button type="button" onClick={() => void syncNow()} className="mt-3 rounded-lg border border-white/60 px-3 py-2 text-xs font-semibold">Retry synchronization</button>
          <button type="button" onClick={() => void reviewConflicts()} className="ml-2 mt-3 rounded-lg border border-white/60 px-3 py-2 text-xs font-semibold">Review versions</button>
        </div>
      )}

      {/* Offline Banner */}
      {!isOnline && (
        <div className="fixed bottom-16 left-4 right-4 z-40 mx-auto flex max-w-sm items-center gap-2 rounded-xl bg-[#3A1518] px-3.5 py-2 text-xs font-medium text-white shadow-lg lg:bottom-5 lg:left-64 lg:right-auto">
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#F3D8D6]" />
          <span>Offline — saved locally ({syncSnapshot.pendingCount} pending)</span>
        </div>
      )}

      {/* Toast Notifications with Undo */}
      <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 lg:bottom-5">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`anim-fade-up flex items-center gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-lg ${
              t.tone === 'accent'
                ? 'border-[#9E1B24] bg-[#9E1B24] text-white'
                : 'border-[#DFB8BA] bg-white text-[#3A1518]'
            }`}
          >
            <span>{t.message}</span>
            {t.undoAction && (
              <button
                type="button"
                onClick={() => {
                  t.undoAction?.();
                  dismissToast(t.id);
                }}
                className="font-semibold underline"
              >
                Undo
              </button>
            )}
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="opacity-70 hover:opacity-100"
              aria-label="Dismiss message"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <PWAUpdateBanner />
    </div>
  );
};

const fitnessReminderInFlight = new Set<string>();
function FitnessReminderScheduler() {
  const { state, ready } = usePlanner();
  const { user } = useAuth();
  useEffect(() => {
    if (usesNativeNotifications() || !ready || !user || !state.fitnessSettings?.reminder?.enabled) return;
    let active = true;
    const check = async () => {
      if (!active || getNotificationPermission() !== 'granted') return;
      const date = dueFitnessReminder(state, new Date());
      if (!date) return;
      const key = 'dearlife:fitness-reminder:v1:' + user.id;
      if (fitnessReminderInFlight.has(key)) return;
      fitnessReminderInFlight.add(key);
      try {
        if (localStorage.getItem(key) === date) return;
        // Reserve before sending; release on failure. Avoid sending if storage is unavailable.
        localStorage.setItem(key, date);
        const ok = await sendConfirmedLocalNotification('Dear, Life', 'A little movement for yourself today. Your planned workout is waiting whenever you are ready.', 'fitness-reminder-' + date);
        if (!ok && localStorage.getItem(key) === date) localStorage.removeItem(key);
      } catch { /* Storage unavailable: skip rather than repeatedly notify. */ }
      finally { fitnessReminderInFlight.delete(key); }
    };
    void check();
    const timer = window.setInterval(check, 30000);
    window.addEventListener('focus', check);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', check); };
  }, [ready, user?.id, state.fitnessSettings, state.fitnessPlan, state.workouts]);
  return null;
}

function NativeReminderScheduler() {
 const {state,ready}=usePlanner();
 const {user}=useAuth();
 useEffect(()=>{
  if(!ready||!user||!usesNativeNotifications())return;
  let active=true;
  const refresh=()=>{
   const now=new Date();
   const date=toLocalDateKey(now);
   const items:{id:string;body:string;at:Date}[]=[];
   const add=(id:string,body:string,time:string|undefined,day:string)=>{
    if(!time||!/^([01]\\d|2[0-3]):[0-5]\\d$/.test(time))return;
    const at=new Date(day+'T'+time+':00');
    if(at>now)items.push({id:'dl:'+user.id+':'+id+':'+day,body,at});
   };
   if(state.settings.reminders.tasks)for(const task of state.tasks)if(!task.archived&&!task.completed)add('task:'+task.id,'You have a planned task waiting.',task.scheduledTime,task.dueDate);
   const plan=state.fitnessPlan?.find(d=>d.dayIndex===(now.getDay()+6)%7);
   if(state.fitnessSettings?.reminder?.enabled&&plan&&plan.type!=='rest'&&plan.targetMinutes>0&&!state.workouts?.some(w=>w.date===date&&w.durationMinutes>0))add('fitness','A little movement for yourself today.',state.fitnessSettings.reminder.time,date);
   if(state.settings.reminders.habits)for(const h of state.habits)if(!h.archived&&h.frequency==='daily'&&(state.habitLogs[date]?.[h.id]??0)<h.targetCount)add('habit:'+h.id,'A little time for your daily habit.',h.reminderTime,date);
   void reconcileNativeReminders(items.sort((a,b)=>a.at.getTime()-b.at.getTime()).slice(0,48),()=>active);
  };
  refresh();window.addEventListener('focus',refresh);const timer=window.setInterval(refresh,60000);
  return()=>{active=false;window.removeEventListener('focus',refresh);window.clearInterval(timer);};
 },[ready,user?.id,state]);
 return null;
}

function FitnessWidgetPublisher() {
  const { state, ready } = usePlanner();
  const { user } = useAuth();
  useEffect(() => {
    if (!ready || !user || state.settings.fitnessWidgetEnabled !== true) {
      void clearWidgetSnapshot();
      return;
    }
    const publish = () => {
      void publishWidgetSnapshot({
        schemaVersion: 1,
        generatedAt: new Date().toISOString(),
        theme: state.settings.theme === 'night' ? 'night' : 'day',
        privacy: { hideNutrition: true, hideFinance: true, hideWellness: false },
        fitness: fitnessWidgetMetrics(state, toLocalDateKey(new Date())),
      });
    };
    // Defer until parent authentication cleanup has been queued.
    const initial = window.setTimeout(publish, 0);
    const timer = window.setInterval(publish, 60000);
    window.addEventListener('focus', publish);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
      window.removeEventListener('focus', publish);
    };
  }, [ready, user?.id, state.workouts, state.stepLogs, state.fitnessSettings, state.settings.fitnessWidgetEnabled, state.settings.theme]);
  return null;
}

const AuthGate: React.FC = () => {
  const { configured, ready, session, isPasswordRecovery } = useAuth();
  const widgetAccount = session?.user.id;
  useEffect(() => { void clearWidgetSnapshot(); if(!widgetAccount||isPasswordRecovery)void reconcileNativeReminders([]); }, [widgetAccount, isPasswordRecovery]);

  if (!ready) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#FDFBF9] text-[#3A1518]">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-[#9E1B24]" />
          <span className="font-display text-lg">Opening Dear, Life…</span>
        </div>
      </div>
    );
  }

  if (isPasswordRecovery) {
    return <AuthView initialMode="reset" />;
  }

  if (configured && !session) {
    return <AuthView initialMode="signin" />;
  }

  return (
    <PlannerProvider key={session?.user.id ?? 'local-preview'}>
      <NutritionProvider>
        <FitnessWidgetPublisher />
        <FitnessReminderScheduler />
        <NativeReminderScheduler />
        <AppShell />
      </NutritionProvider>
    </PlannerProvider>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}
