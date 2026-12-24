import React, { useState } from 'react';
import {
  Bell,
  Cloud,
  CloudOff,
  Download,
  Link2,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sun,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../store/AuthContext';
import { usePlanner } from '../../store/PlannerContext';
import { getNotificationPermission, requestNotificationPermission, sendConfirmedLocalNotification, refreshNotificationPermission } from '../../utils/notifications';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { usePWAInstall } from '../pwa/usePWAInstall';
import { ConnectedAppsView } from './ConnectedAppsView';

export type SettingsTab = 'general' | 'connected_apps';

interface SettingsViewProps {
  initialTab?: SettingsTab;
  onOpenLibrary?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  initialTab = 'general',
  onOpenLibrary,
}) => {
  const { configured, user, signOut, deleteAccount } = useAuth();
  const {
    state,
    isOnline,
    syncSnapshot,
    remoteRecordCount,
    updateSettings,
    syncNow,
    exportData,
    importData,
    resetAllData,
    pushToast,
  } = usePlanner();
  const { isInstalled, isIOS } = usePWAInstall();
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());
  React.useEffect(()=>{let active=true;const refresh=()=>{void refreshNotificationPermission().then(p=>{if(active)setNotifPerm(p);});};refresh();window.addEventListener('focus',refresh);return()=>{active=false;window.removeEventListener('focus',refresh);};},[]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [deleteStep, setDeleteStep] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const handleEnableNotifications = async () => {
    const res = await requestNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      await sendConfirmedLocalNotification('Dear, Life', 'Gentle reminders are now enabled on this device.', 'welcome');
      pushToast({ message: 'Notifications enabled', tone: 'success' });
    } else if (res === 'unsupported') {
      pushToast({ message: 'This device does not support notifications. In-app reminders remain available.' });
    }
  };

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dear-life-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ message: 'Backup exported', tone: 'success' });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importData(text);
    if (!ok) pushToast({ message: 'Could not import backup file. Check format.' });
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setDeleting(true);
    const res = await deleteAccount();
    setDeleting(false);
    pushToast({ message: res.message, tone: res.ok ? 'success' : 'accent' });
    if (res.ok) {
      setDeleteStep(false);
      setDeleteConfirmText('');
    }
  };

  const theme = state.settings.theme === 'night' ? 'night' : 'day';
  const lastSyncFormatted = syncSnapshot.lastSyncedAt
    ? new Date(syncSnapshot.lastSyncedAt).toLocaleString()
    : 'Not synced yet';

  return (
    <div className="dl-village-settings space-y-6 anim-fade-up max-w-3xl">
      <div className="dl-settings-header flex flex-wrap items-end justify-between gap-3 rounded-3xl p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold">Settings &amp; Account</h1>
          <p className="mt-0.5 text-sm opacity-75">
            Account security, connected apps, Day/Night theme, personal targets, and offline storage.
          </p>
        </div>
        <div className="dl-settings-tabs flex flex-wrap items-center gap-1 rounded-lg bg-[#F3EAEB] p-1">
          <button
            type="button"
            onClick={() => setTab('general')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'general' ? 'bg-white text-[#2B1B1E] shadow-xs' : 'text-[#6C565A] hover:text-[#2B1B1E]'
            }`}
          >
            General
          </button>
          <button
            type="button"
            onClick={() => setTab('connected_apps')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'connected_apps' ? 'bg-white text-[#2B1B1E] shadow-xs' : 'text-[#6C565A] hover:text-[#2B1B1E]'
            }`}
          >
            <Link2 className="h-3.5 w-3.5 text-[#A62435]" />
            Connected Apps
          </button>
        </div>
      </div>

      {tab === 'connected_apps' ? (
        <ConnectedAppsView onOpenLibrary={onOpenLibrary} />
      ) : (
        <>
      {/* Account */}
      <section className="sheet-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Account</h2>
            {configured && user ? (
              <p className="mt-1 text-xs opacity-80">
                Signed in as <span className="font-medium">{user.email}</span>
              </p>
            ) : (
              <p className="mt-1 text-xs opacity-80">
                Running in local-only preview mode. Set <code>VITE_SUPABASE_URL</code> and{' '}
                <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in your deployment environment to enable sign-in and cloud sync with your existing Dear, Life Supabase project.
              </p>
            )}
          </div>
          {configured && user && (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFB8BA] px-3.5 py-2 text-xs font-medium hover:bg-[#F9ECEB]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#9E1B24]" />
              Sign out
            </button>
          )}
        </div>

        {configured && user && (
          <div className="border-t border-[#EED8D9] pt-4">
            {!deleteStep ? (
              <button
                type="button"
                onClick={() => setDeleteStep(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9E1B24] hover:underline"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Delete account and all cloud data
              </button>
            ) : (
              <div className="space-y-3 rounded-xl border border-[#DFB8BA] bg-[#FDF4F5] p-4 text-[#3A1518]">
                <p className="text-xs font-medium">
                  This permanently deletes your Dear, Life account and removes your journal records, profile, and local cache. Type <strong>DELETE</strong> to confirm.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="Type DELETE"
                    className="rounded-lg border border-[#DFB8BA] bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE' || deleting}
                    onClick={() => void handleDeleteAccount()}
                    className="rounded-lg bg-[#9E1B24] px-3.5 py-1.5 text-xs font-medium text-white disabled:opacity-45"
                  >
                    {deleting ? 'Deleting…' : 'Confirm deletion'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteStep(false);
                      setDeleteConfirmText('');
                    }}
                    className="text-xs opacity-75"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EED8D9] pt-3.5 text-xs">
          <span className="opacity-75">Manage external companion apps like Booklynn.</span>
          <button
            type="button"
            onClick={() => setTab('connected_apps')}
            className="inline-flex items-center gap-1.5 font-medium text-[#9E1B24] hover:underline"
          >
            <Link2 className="h-3.5 w-3.5" />
            Open Connected Apps
          </button>
        </div>
      </section>

      {/* Appearance */}
      <section className="sheet-card space-y-3 p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold">Appearance</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => updateSettings({ theme: 'day' })}
            className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
              theme === 'day' ? 'border-[#9E1B24] bg-[#F9ECEB] text-[#3A1518]' : 'border-[#EED8D9]'
            }`}
          >
            <Sun className="h-4 w-4 text-[#9E1B24]" />
            <div>
              <p className="text-xs font-semibold">Day paper</p>
              <p className="text-[11px] opacity-75">Warm ivory &amp; lavender</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ theme: 'night' })}
            className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
              theme === 'night' ? 'border-[#D9B26A] bg-[#48212A] text-[#F6E9D8]' : 'border-[#EED8D9]'
            }`}
          >
            <Moon className="h-4 w-4 text-[#C9A24B]" />
            <div>
              <p className="text-xs font-semibold">Midnight village</p>
              <p className="text-[11px] opacity-75">Midnight blue &amp; lavender</p>
            </div>
          </button>
        </div>
      </section>

      <section className="sheet-card space-y-3 p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold">Widget privacy</h2>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={state.settings.fitnessWidgetEnabled === true}
            onChange={e => updateSettings({ fitnessWidgetEnabled: e.target.checked })} />
          Allow Fitness activity and goals on widgets
        </label>
        <p className="text-xs opacity-75">Off by default. Widgets may be visible to other people using your device. Native widget availability depends on the installed iOS build.</p>
      </section>

      <section className="sheet-card space-y-3 p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold">Seasonal landscape</h2>
        <label htmlFor="season-choice" className="block text-sm">Village season</label>
        <select id="season-choice" value={state.settings.seasonOverride ?? 'auto'} onChange={e => updateSettings({seasonOverride: e.target.value as 'auto' | 'winter' | 'spring' | 'summer' | 'autumn'})} className="w-full rounded-lg border border-[#DFB8BA] bg-transparent px-3 py-2 text-sm">
          <option value="auto">Automatic (calendar season)</option><option value="spring">Spring</option><option value="summer">Summer</option><option value="autumn">Autumn</option><option value="winter">Winter</option>
        </select>
        <p className="text-xs opacity-75">Choose a favourite season or let your village change throughout the year.</p>
      </section>
      {/* Personal preferences */}
      <section className="sheet-card space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold">Daily targets &amp; profile</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">Greeting name (optional)</label>
            <input
              type="text"
              value={state.settings.displayName}
              onChange={(e) => updateSettings({ displayName: e.target.value })}
              placeholder="e.g. Anisha"
              className="w-full rounded-lg border border-[#DFB8BA] bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">Hydration unit</label>
            <select
              value={state.settings.waterUnit}
              onChange={(e) => updateSettings({ waterUnit: e.target.value as 'ml' | 'L' })}
              className="w-full rounded-lg border border-[#DFB8BA] bg-transparent px-3 py-2 text-sm"
            >
              <option value="ml">Millilitres (ml)</option>
              <option value="L">Litres (L)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">Daily water goal (ml)</label>
            <input
              type="number"
              min={500}
              max={6000}
              step={100}
              value={state.settings.waterGoalMl}
              onChange={(e) => updateSettings({ waterGoalMl: Math.max(500, Number(e.target.value)) })}
              className="w-full rounded-lg border border-[#DFB8BA] bg-transparent px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">Default glass size (ml)</label>
            <input
              type="number"
              min={50}
              max={1000}
              step={25}
              value={state.settings.servingSizeMl}
              onChange={(e) => updateSettings({ servingSizeMl: Math.max(50, Number(e.target.value)) })}
              className="w-full rounded-lg border border-[#DFB8BA] bg-transparent px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">Sleep goal (hours)</label>
            <input
              type="number"
              min={4}
              max={12}
              step={0.5}
              value={state.settings.sleepGoalHours}
              onChange={(e) => updateSettings({ sleepGoalHours: Math.max(4, Number(e.target.value)) })}
              className="w-full rounded-lg border border-[#DFB8BA] bg-transparent px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">Daily focus target (minutes)</label>
            <input
              type="number"
              min={15}
              max={480}
              step={15}
              value={state.settings.focusDailyMinutes}
              onChange={(e) => updateSettings({ focusDailyMinutes: Math.max(15, Number(e.target.value)) })}
              className="w-full rounded-lg border border-[#DFB8BA] bg-transparent px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">Annual reading goal (books)</label>
            <input
              type="number"
              min={1}
              max={200}
              value={state.settings.readingGoalBooks}
              onChange={(e) => updateSettings({ readingGoalBooks: Math.max(1, Number(e.target.value)) })}
              className="w-full rounded-lg border border-[#DFB8BA] bg-transparent px-3 py-2 text-sm tabular-nums"
            />
          </div>
        </div>
      </section>

      {/* PWA Install */}
      <section className="sheet-card space-y-3 p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold">Install Dear, Life</h2>
        <p className="text-xs leading-relaxed opacity-80">
          {isInstalled
            ? 'Dear, Life is running in standalone installed mode.'
            : isIOS
              ? 'On iPhone or iPad, tap Share in Safari and select Add to Home Screen.'
              : 'Install Dear, Life to your home screen or desktop for full-screen standalone use and offline access.'}
        </p>
        <PWAInstallButton />
      </section>

      {/* Notifications */}
      <section className="sheet-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold">Gentle reminders</h2>
            <p className="text-xs opacity-75">
              Permission: <span className="capitalize font-medium">{notifPerm}</span>
            </p>
          </div>
          {notifPerm !== 'granted' && (
            <button
              type="button"
              onClick={handleEnableNotifications}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFB8BA] px-3.5 py-2 text-xs font-medium hover:bg-[#F9ECEB]"
            >
              <Bell className="h-3.5 w-3.5 text-[#9E1B24]" />
              Enable notifications
            </button>
          )}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {(Object.keys(state.settings.reminders) as (keyof typeof state.settings.reminders)[]).map((key) => (
            <label key={key} className="flex items-center justify-between rounded-lg border border-[#EED8D9] px-3 py-2 text-sm">
              <span className="capitalize">{key} reminders</span>
              <input
                type="checkbox"
                checked={state.settings.reminders[key]}
                onChange={(e) =>
                  updateSettings({
                    reminders: { ...state.settings.reminders, [key]: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#9E1B24]"
              />
            </label>
          ))}
        </div>
        <p className="text-[11px] opacity-70">
          In-app reminders fire while Dear, Life is open or when a focus timer finishes upon resume. True background Web Push alerts on closed tabs and iOS home-screen apps require configuring VAPID keys and a server push sender against the <code>public.push_subscriptions</code> table included in the SQL migration.
        </p>
      </section>

      {/* Real Cloud Sync & Offline Backup */}
      <section className="sheet-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {configured && isOnline && syncSnapshot.status !== 'error' ? (
              <Cloud className="h-4 w-4 text-[#5B7334]" />
            ) : (
              <CloudOff className="h-4 w-4 text-[#9E1B24]" />
            )}
            <h2 className="font-display text-base font-semibold">
              {!configured
                ? 'Local-only mode · IndexedDB active'
                : !isOnline
                  ? 'Offline · Changes queued for cloud sync'
                  : syncSnapshot.status === 'syncing'
                    ? 'Syncing with Supabase…'
                    : syncSnapshot.status === 'error'
                      ? 'Sync needs attention · Changes safe locally'
                      : 'Connected to Supabase'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void syncNow()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFB8BA] px-3 py-1.5 text-xs font-medium hover:bg-[#F9ECEB]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncSnapshot.status === 'syncing' ? 'animate-spin' : ''}`} />
            Sync now ({syncSnapshot.pendingCount} pending)
          </button>
        </div>

        <div className="grid gap-2 text-xs opacity-80 sm:grid-cols-2">
          <p>
            Last confirmed cloud sync: <span className="font-medium tabular-nums">{lastSyncFormatted}</span>
          </p>
          {configured && user && (
            <p>
              Remote journal records: <span className="font-medium tabular-nums">{remoteRecordCount}</span>
            </p>
          )}
        </div>

        {syncSnapshot.lastError && (
          <p className="rounded-lg border border-[#DFB8BA] bg-[#FDF4F5] px-3 py-2 text-xs text-[#9E1B24]">
            {syncSnapshot.lastError}
          </p>
        )}

        <p className="text-xs opacity-75">
          All habits, journal entries, sleep logs, water entries, books, tasks, events, goals, vision board items, and classic chapters persist locally in account-scoped IndexedDB and sync to <code>public.journal_records</code> when connected.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFB8BA] px-3.5 py-2 text-xs font-medium hover:bg-[#F9ECEB]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON backup
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DFB8BA] px-3.5 py-2 text-xs font-medium hover:bg-[#F9ECEB]">
            <Upload className="h-3.5 w-3.5" />
            Import backup
            <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
          </label>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFB8BA] px-3.5 py-2 text-xs font-medium text-[#9E1B24] hover:bg-[#FDF4F5]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset workspace
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await resetAllData();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-[#9E1B24] px-3 py-2 text-xs font-medium text-white"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs opacity-75"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
        </>
      )}
    </div>
  );
};
