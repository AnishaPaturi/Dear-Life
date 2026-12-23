import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Clock,
  Copy,
  History,
  Link2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Unlink,
  Utensils,
} from 'lucide-react';
import {
  disconnectRemoteProvider,
  fetchBooklynnSnapshot,
  type BooklynnSnapshot,
  requestRemoteSync,
  startAccountLinking,
  updateRemotePermissions,
} from '../../lib/integrations/client';
import {
  BOOKLYNN_PERMISSIONS,
  INTEGRATION_PROVIDERS,
  createInitialConnection,
} from '../../lib/integrations/registry';
import type {
  IntegrationConnection,
  IntegrationLinkStartResult,
  IntegrationProviderId,
  PermissionDefinition,
} from '../../lib/integrations/types';
import { useAuth } from '../../store/AuthContext';
import { usePlanner } from '../../store/PlannerContext';
import { Modal } from '../shared/Modal';

// Helper type safe narrowing for permission group display
const PERMISSION_GROUPS: {
  id: PermissionDefinition['group'];
  title: string;
  subtitle: string;
}[] = [
  {
    id: 'activity',
    title: 'Reading & listening activity',
    subtitle: 'Time, measurable pages, audiobook minutes, habits, goals, streaks, and optional calendar sessions.',
  },
  {
    id: 'library',
    title: 'Library & bookshelf metadata',
    subtitle: 'Title, author, ISBN, format, completion dates, and authorized cover URLs (never ebook or audio files).',
  },
  {
    id: 'journal',
    title: 'Private journal content',
    subtitle: 'Optional and disabled by default. Only shared when you explicitly turn a category on.',
  },
];

function statusLabel(status: IntegrationConnection['status'], availability: string): string {
  if (status === 'connected') return 'Connected';
  if (status === 'error') return 'Sync error';
  if (status === 'pending') return 'Authorization pending';
  if (status === 'disconnected') return 'Disconnected';
  if (status === 'revoked') return 'Access revoked';
  if (availability === 'planned') return 'Planned companion';
  return 'Integration pending';
}

function statusDotColor(status: IntegrationConnection['status'], availability: string): string {
  if (status === 'connected') return '#4E7A61';
  if (status === 'error') return '#A62435';
  if (status === 'disconnected' || status === 'revoked') return '#8C767A';
  if (availability === 'planned') return '#B88435';
  return '#4A89AA';
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return 'Not yet synced';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not yet synced';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function providerIcon(id: IntegrationProviderId) {
  if (id === 'booklynn') return <BookOpen className="h-5 w-5" />;
  if (id === 'kitty_bites') return <Utensils className="h-5 w-5" />;
  return <Sparkles className="h-5 w-5" />;
}

interface ConnectedAppsViewProps {
  onOpenLibrary?: () => void;
}

export const ConnectedAppsView: React.FC<ConnectedAppsViewProps> = ({ onOpenLibrary }) => {
  const { configured, user } = useAuth();
  const {
    state,
    isOnline,
    updateSettings,
    updateIntegrationPermissions,
    updateIntegrationPrefs,
    addIntegrationSyncLog,
    disconnectIntegration,
    pushToast,
  } = usePlanner();

  const [linkingBusy, setLinkingBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [activeNotice, setActiveNotice] = useState<{ tone: 'info' | 'error' | 'ok'; text: string } | null>(null);
  const [issuedCode, setIssuedCode] = useState<IntegrationLinkStartResult | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);
  const [disconnectMode, setDisconnectMode] = useState<'keep' | 'journal_only' | 'remove_all'>('keep');
  const [showPermissions, setShowPermissions] = useState(true);

  const intState = state.integrationState;
  const booklynnDef = INTEGRATION_PROVIDERS.find((p) => p.id === 'booklynn')!;
  const [remote, setRemote] = useState<BooklynnSnapshot | null>(null);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const localConn = intState?.connections?.booklynn ?? createInitialConnection('booklynn');
  const booklynnConn: IntegrationConnection = remote ? {
    ...localConn,
    status: remote.link ? 'connected' : 'not_connected',
    id: remote.link?.id ?? localConn.id,
    externalAccountId: remote.link?.account ?? null,
    connectedAt: remote.link?.linked ?? null,
    lastSyncedAt: remote.link?.synced ?? null,
  } : localConn;
  useEffect(() => {
    let cancelled = false;
    setRemote(null);
    setRemoteError(null);
    if (!configured || !user || !isOnline) return;
    const refresh = async () => {
      const res = await fetchBooklynnSnapshot();
      if (cancelled) return;
      if (res.ok && res.data) {
        setRemote(res.data);
        setRemoteError(null);
        if (res.data.link) setIssuedCode(null);
      } else setRemoteError(res.message);
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 15000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [configured, user?.id, isOnline]);
  const otherProviders = INTEGRATION_PROVIDERS.filter((p) => p.id !== 'booklynn');

  const connectedCount = useMemo(
    () =>
      Object.values(intState?.connections ?? {}).filter((c) => c.providerId !== 'booklynn' && c.status === 'connected').length + (booklynnConn.status === 'connected' ? 1 : 0),
    [intState?.connections, booklynnConn.status],
  );

  const syncLogs = intState?.syncLogs ?? [];
  const canTryRemote = configured && Boolean(user) && isOnline;

  const handleConnectBooklynn = async () => {
    setLinkingBusy(true);
    setActiveNotice(null);
    setIssuedCode(null);

    const res = await startAccountLinking('booklynn', booklynnConn.permissions);
    setLinkingBusy(false);

    if (res.ok && res.data) {
      setIssuedCode(res.data);
      setActiveNotice({
        tone: 'ok',
        text: 'Single-use linking code generated. Open Booklynn to complete secure pairing before its short expiration.',
      });
      addIntegrationSyncLog({
        providerId: 'booklynn',
        action: 'link_started',
        status: 'pending',
        summary: 'Issued single-use account linking code. Waiting for Booklynn to complete exchange.',
      });
      return;
    }

    setActiveNotice({
      tone: 'info',
      text: res.message,
    });
    addIntegrationSyncLog({
      providerId: 'booklynn',
      action: 'link_failed',
      status: 'warning',
      summary: res.message,
    });
  };

  const handleManualSync = async () => {
    if (!isOnline) {
      setActiveNotice({
        tone: 'info',
        text: 'You are offline. Sync requests will be available once your connection returns.',
      });
      return;
    }
    setSyncBusy(true);
    setActiveNotice(null);
    const res = await requestRemoteSync('booklynn');
    setSyncBusy(false);

    if (res.ok) {
      const snapshot = await fetchBooklynnSnapshot();
      if (snapshot.ok && snapshot.data) setRemote(snapshot.data);
      setActiveNotice({
        tone: 'ok',
        text: 'Manual sync request queued. Incoming activity will appear once Booklynn sends signed events.',
      });
      addIntegrationSyncLog({
        providerId: 'booklynn',
        action: 'sync_requested',
        status: 'ok',
        summary: 'Manual sync requested by user.',
      });
    } else {
      setActiveNotice({
        tone: 'info',
        text:
          booklynnConn.status === 'connected'
            ? res.message
            : 'Booklynn backend integration is pending. Once deployed and linked, manual sync will fetch new sessions here.',
      });
      addIntegrationSyncLog({
        providerId: 'booklynn',
        action: 'sync_requested',
        status: 'pending',
        summary: res.message,
      });
    }
  };

  const handleTogglePermission = async (key: PermissionDefinition['key'], nextValue: boolean) => {
    if (booklynnConn.status === 'connected') {
      pushToast({ message: 'Remote permission management is not yet migrated.' });
      return;
    }
    updateIntegrationPermissions('booklynn', { [key]: nextValue });
    if (booklynnConn.status === 'connected' && canTryRemote) {
      const res = await updateRemotePermissions(booklynnConn.id, { [key]: nextValue });
      if (!res.ok) {
        pushToast({ message: res.message });
      }
    }
  };

  const handleCopyCode = async () => {
    if (!issuedCode?.authorizationCode) return;
    try {
      await navigator.clipboard.writeText(issuedCode.authorizationCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      pushToast({ message: 'Copy failed — please select and copy the code manually.' });
    }
  };

  const handleConfirmDisconnect = async () => {
    const options =
      disconnectMode === 'remove_all'
        ? { removeImportedData: true }
        : disconnectMode === 'journal_only'
          ? { removeImportedData: false, removePrivateJournalOnly: true }
          : { removeImportedData: false };

    disconnectIntegration('booklynn', options);
    if (canTryRemote && booklynnConn.status === 'connected') {
      const res = await disconnectRemoteProvider('booklynn', options);
      if (!res.ok) pushToast({ message: res.message });
    }
    setIssuedCode(null);
    setDisconnectOpen(false);
    setActiveNotice({
      tone: 'info',
      text:
        disconnectMode === 'remove_all'
          ? 'Booklynn disconnected and all imported reading activity removed.'
          : disconnectMode === 'journal_only'
            ? 'Booklynn disconnected and imported journal notes removed.'
            : 'Booklynn disconnected. Previously imported records remain safely in Dear, Life.',
    });
  };

  const isBooklynnConnected = booklynnConn.status === 'connected';
  const importedCount = Object.values(intState?.externalActivities ?? {}).filter(
    (r) => r.providerId === 'booklynn' && !r.isDeleted,
  ).length;
  const importedBooksCount = state.books.filter((b) => b.source === 'booklynn').length;

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold">Connected Apps</h2>
          <p className="mt-0.5 text-xs opacity-75">
            Secure companion integrations controlled by your privacy permissions.
          </p>
        </div>
        <p className="text-xs opacity-70 tabular-nums">
          {connectedCount} connected · {INTEGRATION_PROVIDERS.length} available
        </p>
      </div>

      {/* Honest optionality notice: users can always manage books right here */}
      <div className="sheet-card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F9ECEB] text-[#A62435]">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {connectedCount === 0 ? 'Connections are optional' : `${connectedCount} app connected`}
            </p>
            <p className="text-xs opacity-75">
              Connect Booklynn to sync automatically, or search and manage books directly in your Dear, Life Library.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isOnline && (
            <span className="text-xs font-medium text-[#A62435]">Offline mode</span>
          )}
          {onOpenLibrary && (
            <button
              type="button"
              onClick={() => {
                updateSettings({ readingSource: 'local' });
                onOpenLibrary();
              }}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#DFB8BA] px-3 text-xs font-medium text-[#A62435] hover:bg-[#FDF4F5] whitespace-nowrap"
            >
              Manage books here
            </button>
          )}
        </div>
      </div>

      {/* Primary Integration Card: Booklynn */}
      <article className="sheet-card overflow-hidden">
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                style={{ backgroundColor: booklynnDef.pastelBg, color: booklynnDef.accentColor }}
              >
                {providerIcon(booklynnDef.id)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h3 className="font-display text-lg font-semibold">{booklynnDef.name}</h3>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium opacity-80">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: statusDotColor(booklynnConn.status, booklynnDef.availability) }}
                    />
                    {statusLabel(booklynnConn.status, booklynnDef.availability)}
                  </span>
                </div>
                <p className="text-xs opacity-75">{booklynnDef.tagline}</p>
                <p className="mt-2 max-w-2xl text-xs leading-relaxed opacity-85">
                  {booklynnDef.description}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isBooklynnConnected ? (
                <button
                  type="button"
                  disabled={linkingBusy || (canTryRemote && !remote)}
                  onClick={() => void handleConnectBooklynn()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#A62435] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#8B1C2B] disabled:opacity-50 whitespace-nowrap"
                >
                  {linkingBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" />
                  )}
                  {booklynnConn.status === 'disconnected' ? 'Reconnect Booklynn' : 'Connect Booklynn'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={true}
                  title="Remote disconnection is not yet migrated"
                  onClick={() => setDisconnectOpen(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DFB8BA] px-3.5 py-2 text-xs font-medium text-[#A62435] hover:bg-[#FDF4F5] whitespace-nowrap"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  Disconnect
                </button>
              )}

              <button
                type="button"
                disabled={syncBusy}
                onClick={() => void handleManualSync()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DFB8BA] px-3.5 py-2 text-xs font-medium hover:bg-[#F9ECEB] disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncBusy ? 'animate-spin' : ''}`} />
                Sync now
              </button>
            </div>
          </div>

          {/* Metadata row — clean text, no pills */}
          <div className="grid gap-3 border-t border-[#F0E2E3] pt-3.5 text-xs sm:grid-cols-3">
            <div>
              <p className="opacity-60">Last synchronized</p>
              <p className="mt-0.5 font-medium tabular-nums">
                {formatTimestamp(booklynnConn.lastSyncedAt)}
              </p>
            </div>
            <div>
              <p className="opacity-60">Contract version</p>
              <p className="mt-0.5 font-medium tabular-nums">v{booklynnDef.schemaVersion}</p>
            </div>
            <div>
              <p className="opacity-60">Synced records</p>
              <p className="mt-0.5 font-medium tabular-nums">
                {importedBooksCount} books · {importedCount} events
              </p>
            </div>
          </div>

          {/* Honest integration-pending notice */}
          {booklynnConn.status === 'integration_pending' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#D9E8F2] bg-[#F2F7FA] px-4 py-3 text-xs text-[#2B4B5F]">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#4A89AA]" />
              <div className="space-y-0.5">
                <p className="font-semibold">Awaiting Booklynn backend pairing</p>
                <p className="leading-relaxed opacity-90">
                  Dear, Life&apos;s receiving API, permissions, and dashboard infrastructure are ready.
                  Live authorization and automatic reading sync will activate once Booklynn&apos;s backend
                  is deployed and paired using the handover specification.
                </p>
              </div>
            </div>
          )}

          {/* Integration error & retry */}
          {booklynnConn.lastErrorMessage && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DFB8BA] bg-[#FDF4F5] px-4 py-3 text-xs text-[#8B1C2B]">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Sync needs attention{booklynnConn.lastErrorCode ? ` (${booklynnConn.lastErrorCode})` : ''}
                  </p>
                  <p className="opacity-90">{booklynnConn.lastErrorMessage}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleManualSync()}
                className="rounded-lg border border-[#A62435]/40 bg-white px-3 py-1.5 text-xs font-medium text-[#A62435] hover:bg-[#F9ECEB]"
              >
                Retry sync
              </button>
            </div>
          )}

          {remoteError && <p role="alert" className="text-xs text-[#A62435]">{remoteError}</p>}
          {remote?.link && (
            <div className="text-xs space-y-1">
              <p>Historical import: {remote.link.finished ? 'Complete' : 'In progress'}</p>
              <p>Records in latest server page: {remote.records.length}</p>
              {remote.log?.filter((entry) => entry.reason).slice(0, 3).map((entry, i) => (
                <p key={i} className="text-[#A62435]">Sync issue: {entry.reason}</p>
              ))}
            </div>
          )}
          {/* Live feedback banner */}
          {activeNotice && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                activeNotice.tone === 'ok'
                  ? 'border-[#C9DFCF] bg-[#EEF6F1] text-[#2E523D]'
                  : activeNotice.tone === 'error'
                    ? 'border-[#DFB8BA] bg-[#FDF4F5] text-[#8B1C2B]'
                    : 'border-[#E8DDDE] bg-[#FBF8F7] text-[#4F3B3E]'
              }`}
            >
              {activeNotice.text}
            </div>
          )}

          {/* Single-use linking code panel (only shown when Edge Function actually returns one) */}
          {issuedCode && (
            <div className="space-y-2 rounded-xl border border-[#E3D5D7] bg-[#FBF8F7] p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#2B1B1E]">Single-use linking code</p>
                <span className="opacity-70 tabular-nums">
                  Expires {formatTimestamp(issuedCode.expiresAt)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <code className="flex-1 truncate rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 font-mono text-xs text-[#2B1B1E]">
                  {issuedCode.authorizationCode}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 font-medium text-[#2B1B1E] hover:bg-[#F5EFEE]"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-[#4E7A61]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
                {issuedCode.deepLinkUrl && (
                  <a
                    href={issuedCode.deepLinkUrl}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#A62435] px-3 py-2 font-medium text-white hover:bg-[#8B1C2B]"
                  >
                    Open Booklynn
                  </a>
                )}
              </div>
            </div>
          )}

          {/* Sync Preferences */}
          <div className="grid gap-2.5 border-t border-[#F0E2E3] pt-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#EED8D9] px-3.5 py-2.5 text-xs">
              <div>
                <p className="font-medium">Show reading sessions on calendar</p>
                <p className="text-[11px] opacity-70">Optional layer with distinct styling.</p>
              </div>
              <input
                type="checkbox"
                checked={booklynnConn.calendarLayerEnabled}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  updateIntegrationPrefs('booklynn', { calendarLayerEnabled: enabled });
                  void handleTogglePermission('calendar_activity', enabled);
                }}
                className="h-4 w-4 shrink-0 accent-[#A62435]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#EED8D9] px-3.5 py-2.5 text-xs">
              <div>
                <p className="font-medium">Count audiobooks in book goals</p>
                <p className="text-[11px] opacity-70">Tracks listening time separately from pages.</p>
              </div>
              <input
                type="checkbox"
                checked={booklynnConn.includeAudiobooksInBookGoals}
                onChange={(e) =>
                  updateIntegrationPrefs('booklynn', { includeAudiobooksInBookGoals: e.target.checked })
                }
                className="h-4 w-4 shrink-0 accent-[#A62435]"
              />
            </label>
          </div>
        </div>

        {/* Privacy & Permissions Accordion */}
        <div className="border-t border-[#F0E2E3] bg-[#FBF8F7]/65 px-5 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-sm font-semibold text-[#2B1B1E]">
                Privacy &amp; permissions
              </h4>
              <p className="text-[11px] text-[#6C565A]">
                Private journal imports remain off unless you turn them on.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPermissions((v) => !v)}
              className="text-xs font-medium text-[#A62435] hover:underline"
            >
              {showPermissions ? 'Hide controls' : 'Manage permissions'}
            </button>
          </div>

          {showPermissions && (
            <div className="mt-4 space-y-5">
              {PERMISSION_GROUPS.map((group) => {
                const defs = BOOKLYNN_PERMISSIONS.filter((d) => d.group === group.id);
                return (
                  <div key={group.id} className="space-y-2">
                    <div>
                      <p className="text-xs font-semibold text-[#2B1B1E]">{group.title}</p>
                      <p className="text-[11px] text-[#6C565A]">{group.subtitle}</p>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {defs.map((def) => {
                        const checked = booklynnConn.permissions[def.key] ?? def.defaultEnabled;
                        return (
                          <label
                            key={def.key}
                            className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[#E8DDDE] bg-white px-3.5 py-2.5 text-left"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-[#2B1B1E]">
                                {def.label}
                                {def.sensitive && (
                                  <span className="ml-1.5 text-[10px] font-normal text-[#8C767A]">
                                    (opt-in)
                                  </span>
                                )}
                              </p>
                              <p className="mt-0.5 text-[11px] leading-snug text-[#6C565A]">
                                {def.description}
                              </p>
                            </div>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => void handleTogglePermission(def.key, e.target.checked)}
                              className="mt-0.5 h-4 w-4 shrink-0 accent-[#A62435]"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Disconnect option even when disconnected with residual imported data */}
        {(importedCount > 0 || importedBooksCount > 0) && !isBooklynnConnected && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0E2E3] px-5 py-3 text-xs sm:px-6">
            <span className="opacity-75">
              Imported Booklynn records are currently stored in Dear, Life.
            </span>
            <button
              type="button"
              onClick={() => setDisconnectOpen(true)}
              className="font-medium text-[#A62435] hover:underline"
            >
              Manage imported data
            </button>
          </div>
        )}
      </article>

      {/* Extensible Companion Apps (Planned) */}
      {otherProviders.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider opacity-65">
            Future companions
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {otherProviders.map((prov) => (
              <div key={prov.id} className="sheet-card flex items-start justify-between gap-3 p-4">
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: prov.pastelBg, color: prov.accentColor }}
                  >
                    {providerIcon(prov.id)}
                  </div>
                  <div>
                    <p className="font-display text-sm font-semibold">{prov.name}</p>
                    <p className="text-[11px] opacity-70">{prov.tagline}</p>
                    <p className="mt-1 text-[11px] leading-relaxed opacity-80">{prov.description}</p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] font-medium opacity-60">Planned</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Connection & Sync History */}
      <section className="sheet-card space-y-3 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#A62435]" />
          <h3 className="font-display text-base font-semibold">Connection &amp; sync history</h3>
        </div>
        {syncLogs.length === 0 ? (
          <p className="text-xs opacity-70">
            No integration events recorded yet. Authorization attempts, permission changes, and sync activity will appear here.
          </p>
        ) : (
          <ul className="divide-y divide-[#F0E2E3]">
            {syncLogs.slice(0, 12).map((log) => (
              <li key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        log.status === 'ok'
                          ? '#4E7A61'
                          : log.status === 'error'
                            ? '#A62435'
                            : log.status === 'warning'
                              ? '#B88435'
                              : '#4A89AA',
                    }}
                  />
                  <span className="truncate">{log.summary}</span>
                </div>
                <span className="shrink-0 text-[11px] opacity-60 tabular-nums">
                  {formatTimestamp(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Disconnect confirmation modal */}
      <Modal
        open={disconnectOpen}
        onClose={() => setDisconnectOpen(false)}
        title="Disconnect Booklynn"
      >
        <div className="space-y-4 text-xs text-[#3A1518]">
          <p className="leading-relaxed opacity-85">
            Choose what happens to previously imported reading activity, books, and optional journal notes.
            Manual Dear, Life entries are never removed.
          </p>

          <div className="space-y-2">
            {(
              [
                ['keep', 'Keep previously imported activity', 'Stops future syncing while preserving reading history and bookshelf items.'],
                ['journal_only', 'Remove private journal imports only', 'Deletes imported reviews, highlights, annotations, and voice-note transcripts.'],
                ['remove_all', 'Remove all imported Booklynn data', 'Clears synced books, calendar sessions, reading activity records, and imported notes.'],
              ] as const
            ).map(([val, title, desc]) => (
              <label
                key={val}
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 ${
                  disconnectMode === val ? 'border-[#A62435] bg-[#FDF4F5]' : 'border-[#E8DDDE]'
                }`}
              >
                <input
                  type="radio"
                  name="disconnectMode"
                  checked={disconnectMode === val}
                  onChange={() => setDisconnectMode(val)}
                  className="mt-0.5 accent-[#A62435]"
                />
                <div>
                  <p className="font-semibold text-[#2B1B1E]">{title}</p>
                  <p className="mt-0.5 text-[11px] text-[#6C565A]">{desc}</p>
                </div>
              </label>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDisconnectOpen(false)}
              className="rounded-lg border border-[#E3D5D7] px-4 py-2 text-xs font-medium text-[#6C565A]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleConfirmDisconnect()}
              className="rounded-lg bg-[#A62435] px-4 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
            >
              Confirm disconnect
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
