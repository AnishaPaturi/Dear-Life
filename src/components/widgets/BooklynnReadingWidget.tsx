import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  ExternalLink,
  Headphones,
  Link2,
  Plus,
  WifiOff,
} from 'lucide-react';
import { buildBooklynnDeepLink } from '../../lib/integrations/booklynnHandler';
import { aggregateReadingByDate } from '../../lib/integrations/processor';
import { createInitialConnection } from '../../lib/integrations/registry';
import { usePlanner } from '../../store/PlannerContext';
import { toLocalDateKey } from '../../utils/dates';
import { BookCoverArt } from '../shared/BookCoverArt';

interface BooklynnReadingWidgetProps {
  onOpenConnectedApps: () => void;
  onOpenBookshelf: () => void;
  loading?: boolean;
}

/**
 * Reading & Library dashboard widget offering an explicit user choice:
 * 1. Manage & search books directly inside Dear, Life (local library), OR
 * 2. Connect Booklynn to sync reading sessions, audiobooks, and bookshelf automatically.
 *
 * Covers all 7 Booklynn states (loading, integration_pending, not_connected,
 * sync_error, offline, empty, multiple currently reading) with zero fabricated stats.
 */
export const BooklynnReadingWidget: React.FC<BooklynnReadingWidgetProps> = ({
  onOpenConnectedApps,
  onOpenBookshelf,
  loading = false,
}) => {
  const { state, ready, isOnline, updateSettings, pushToast } = usePlanner();
  const today = toLocalDateKey();

  const conn =
    state.integrationState?.connections?.booklynn ?? createInitialConnection('booklynn');
  const activities = state.integrationState?.externalActivities ?? {};

  const readingSource = state.settings.readingSource;
  const effectiveSource: 'choice' | 'local' | 'booklynn' =
    conn.status === 'connected'
      ? 'booklynn'
      : readingSource === 'local'
        ? 'local'
        : readingSource === 'booklynn'
          ? 'booklynn'
          : 'choice';

  const todayAgg = useMemo(
    () => aggregateReadingByDate(activities, today),
    [activities, today],
  );

  const syncedReadingBooks = useMemo(
    () => state.books.filter((b) => b.source === 'booklynn' && b.status === 'reading'),
    [state.books],
  );

  const localReadingBooks = useMemo(
    () => state.books.filter((b) => b.status === 'reading'),
    [state.books],
  );

  const localCompletedCount = useMemo(
    () => state.books.filter((b) => b.status === 'completed').length,
    [state.books],
  );

  const streakDays = state.integrationState?.readingStreakDays ?? 0;

  const syncedCompletedThisYear = useMemo(() => {
    const yearPrefix = today.slice(0, 4);
    const ids = new Set<string>();
    for (const rec of Object.values(activities)) {
      if (rec.isDeleted || !rec.externalBookId || !rec.dateKey.startsWith(yearPrefix)) continue;
      if (rec.eventType === 'reading.book.completed') ids.add(rec.externalBookId);
      if (rec.eventType === 'audiobook.completed' && conn.includeAudiobooksInBookGoals) {
        ids.add(rec.externalBookId);
      }
    }
    return ids.size;
  }, [activities, today, conn.includeAudiobooksInBookGoals]);

  const handleOpenInBooklynn = (externalBookId?: string, deepLinkUrl?: string) => {
    const url = buildBooklynnDeepLink(externalBookId, deepLinkUrl);
    if (!url) return;
    pushToast({
      message: 'Attempting to open Booklynn. Install the Booklynn app if nothing launches.',
    });
    window.location.href = url;
  };

  if (loading || !ready) {
    return (
      <section className="dl-village-reading sheet-card animate-pulse p-5">
        <div className="flex items-center justify-between">
          <div className="h-5 w-40 rounded-md bg-[#EFE6E7]" />
          <div className="h-4 w-24 rounded-md bg-[#F3EAEB]" />
        </div>
        <div className="mt-4 h-16 rounded-xl bg-[#F6EFEF]" />
      </section>
    );
  }

  const headerEmblem = (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F9ECEB] text-[#A62435]">
      <BookOpen className="h-5 w-5" />
    </span>
  );

  const offlineNotice = !isOnline ? (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8C767A]">
      <WifiOff className="h-3.5 w-3.5" />
      Offline · showing saved data
    </span>
  ) : null;

  // Choice state: user hasn't picked a preference yet (and Booklynn isn't connected)
  if (effectiveSource === 'choice') {
    return (
      <section className="dl-village-reading sheet-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {headerEmblem}
            <div>
              <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">
                Reading &amp; Library
              </h2>
              <p className="mt-0.5 text-xs text-[#6C565A]">
                Choose how you want to track books — switch anytime.
              </p>
            </div>
          </div>
          {offlineNotice}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              updateSettings({ readingSource: 'local' });
              onOpenBookshelf();
            }}
            className="flex flex-col items-start justify-between gap-2 rounded-2xl border border-[#EFE5E4] bg-[#FBF9F7] p-4 text-left transition-colors hover:border-[#A62435]/40 hover:bg-[#FDF4F5]"
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-sm font-semibold text-[#2B1B1E]">
                Manage books right here
              </span>
              <Plus className="h-4 w-4 text-[#A62435]" />
            </div>
            <p className="text-xs leading-relaxed text-[#6C565A]">
              Search real books or add titles manually straight to your Dear, Life shelf.
            </p>
            <span className="text-xs font-medium text-[#A62435] tabular-nums">
              {localReadingBooks.length} reading · {localCompletedCount} finished
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              updateSettings({ readingSource: 'booklynn' });
              onOpenConnectedApps();
            }}
            className="flex flex-col items-start justify-between gap-2 rounded-2xl border border-[#EFE5E4] bg-[#FBF9F7] p-4 text-left transition-colors hover:border-[#4A89AA]/50 hover:bg-[#F2F7FA]"
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-sm font-semibold text-[#2B1B1E]">
                Connect Booklynn
              </span>
              <Link2 className="h-4 w-4 text-[#4A89AA]" />
            </div>
            <p className="text-xs leading-relaxed text-[#6C565A]">
              Sync reading sessions, audiobook listening time, and progress automatically.
            </p>
            <span className="text-xs font-medium text-[#4A89AA]">
              {conn.status === 'integration_pending' ? 'Integration pending' : 'Open Connected Apps'}
            </span>
          </button>
        </div>
      </section>
    );
  }

  // Local mode: directly manage and track books right inside Dear, Life
  if (effectiveSource === 'local') {
    return (
      <section className="dl-village-reading sheet-card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            {headerEmblem}
            <div>
              <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">
                Reading &amp; Library
              </h2>
              <p className="mt-0.5 text-xs text-[#6C565A] tabular-nums">
                {localReadingBooks.length} reading now · {localCompletedCount} / {state.settings.readingGoalBooks} finished this year
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {offlineNotice}
            <button
              type="button"
              onClick={() => updateSettings({ readingSource: 'booklynn' })}
              className="text-[11px] font-medium text-[#6C565A] hover:text-[#A62435] hover:underline whitespace-nowrap"
            >
              Use Booklynn instead
            </button>
            <button
              type="button"
              onClick={onOpenBookshelf}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl bg-[#A62435] px-3.5 text-xs font-medium text-white hover:bg-[#8B1C2B] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Add or open shelf
            </button>
          </div>
        </div>

        {localReadingBooks.length === 0 ? (
          <p className="text-xs text-[#6C565A]">
            Your shelf is ready — search for a book or add one manually in your Library.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {localReadingBooks.slice(0, 3).map((book, idx) => {
              const isAudio = book.format === 'audiobook';
              const pct = isAudio
                ? Math.round(book.audioProgressPct ?? 0)
                : Math.round(
                    book.progressPct ??
                      (book.pagesRead / Math.max(1, book.totalPages)) * 100,
                  );
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={onOpenBookshelf}
                  className="flex items-center gap-3 rounded-2xl border border-[#EFE5E4] bg-[#FBF9F7] p-3 text-left transition-colors hover:border-[#DEC6C9]"
                >
                  <div className="h-16 w-12 shrink-0 overflow-hidden rounded-md shadow-xs">
                    <BookCoverArt book={book} index={idx} size="sm" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#2B1B1E]">{book.title}</p>
                    <p className="truncate text-[11px] text-[#6C565A]">{book.author}</p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EBDEDE]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(0, pct))}%`,
                            backgroundColor: book.spineColor || '#A62435',
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-[#6C565A] tabular-nums">
                        {Math.min(100, Math.max(0, pct))}%
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // Booklynn mode: Sync error
  if (conn.status === 'error' || (conn.status === 'connected' && conn.lastErrorMessage)) {
    return (
      <section className="sheet-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {headerEmblem}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Booklynn reading</h2>
                <AlertCircle className="h-4 w-4 text-[#A62435]" />
              </div>
              <p className="mt-0.5 text-xs text-[#8B1C2B]">
                {conn.lastErrorMessage || 'Synchronization paused after an error. Retry from Connected Apps.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {offlineNotice}
            <button
              type="button"
              onClick={() => updateSettings({ readingSource: 'local' })}
              className="text-[11px] font-medium text-[#6C565A] hover:underline whitespace-nowrap"
            >
              Add books here
            </button>
            <button
              type="button"
              onClick={onOpenConnectedApps}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#A62435] px-3.5 text-xs font-medium text-white hover:bg-[#8B1C2B] whitespace-nowrap"
            >
              Review &amp; retry
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Booklynn mode: Integration pending
  if (conn.status === 'integration_pending') {
    return (
      <section className="sheet-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {headerEmblem}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Reading &amp; Booklynn</h2>
              <span className="text-[11px] font-medium text-[#4A89AA]">Integration pending</span>
            </div>
            <p className="mt-0.5 text-xs text-[#6C565A]">
              Booklynn pairing isn&apos;t live yet. You can wait for sync or add and track books directly here anytime.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {offlineNotice}
          <button
            type="button"
            onClick={() => {
              updateSettings({ readingSource: 'local' });
              onOpenBookshelf();
            }}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E8DDDE] bg-[#FBF8F7] px-3 text-xs font-medium text-[#2B1B1E] hover:bg-[#F5EFEE] whitespace-nowrap"
          >
            Add books here
          </button>
          <button
            type="button"
            onClick={onOpenConnectedApps}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#A62435] px-3.5 text-xs font-medium text-white hover:bg-[#8B1C2B] whitespace-nowrap"
          >
            <Link2 className="h-3.5 w-3.5" />
            Connected apps
          </button>
        </div>
      </section>
    );
  }

  // Booklynn mode: Not connected / disconnected / revoked
  if (conn.status !== 'connected') {
    return (
      <section className="sheet-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {headerEmblem}
          <div>
            <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Reading &amp; Booklynn</h2>
            <p className="mt-0.5 text-xs text-[#6C565A]">
              {conn.status === 'disconnected'
                ? 'Booklynn is disconnected. Reconnect anytime or manage books right here.'
                : 'Pair Booklynn to sync reading sessions automatically, or add books directly here.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {offlineNotice}
          <button
            type="button"
            onClick={() => {
              updateSettings({ readingSource: 'local' });
              onOpenBookshelf();
            }}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E8DDDE] bg-[#FBF8F7] px-3 text-xs font-medium text-[#2B1B1E] hover:bg-[#F5EFEE] whitespace-nowrap"
          >
            Add books here
          </button>
          <button
            type="button"
            onClick={onOpenConnectedApps}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#A62435] px-3.5 text-xs font-medium text-white hover:bg-[#8B1C2B] whitespace-nowrap"
          >
            <Link2 className="h-3.5 w-3.5" />
            Connect Booklynn
          </button>
        </div>
      </section>
    );
  }

  const hasTodayActivity =
    todayAgg.readingMinutes > 0 ||
    todayAgg.pagesRead > 0 ||
    todayAgg.audiobookMinutes > 0;

  // Connected, empty state
  if (!hasTodayActivity && syncedReadingBooks.length === 0) {
    return (
      <section className="sheet-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div className="flex items-center gap-3.5">
          {headerEmblem}
          <div>
            <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Reading &amp; Booklynn</h2>
            <p className="mt-0.5 text-xs text-[#6C565A]">
              Connected and waiting for your next session in Booklynn. You can also add books directly on your shelf.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {offlineNotice}
          <button
            type="button"
            onClick={onOpenBookshelf}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E8DDDE] bg-[#FBF8F7] px-3 text-xs font-medium text-[#2B1B1E] hover:bg-[#F5EFEE] whitespace-nowrap"
          >
            Add book here
          </button>
          <button
            type="button"
            onClick={() => handleOpenInBooklynn()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DFB8BA] px-3.5 text-xs font-medium text-[#A62435] hover:bg-[#FDF4F5] whitespace-nowrap"
          >
            Open Booklynn
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  // Connected with real activity & multiple currently reading books
  return (
    <section className="dl-village-reading sheet-card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          {headerEmblem}
          <div>
            <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Reading &amp; Booklynn</h2>
            <p className="mt-0.5 text-xs text-[#6C565A] tabular-nums">
              {todayAgg.readingMinutes} min read today
              {conn.permissions.pages_read && ` · ${todayAgg.pagesRead} pages`}
              {conn.permissions.audiobook_listening_time && todayAgg.audiobookMinutes > 0 && (
                <>
                  {' · '}
                  <span className="inline-flex items-center gap-1">
                    <Headphones className="h-3 w-3" />
                    {todayAgg.audiobookMinutes} min audio
                  </span>
                </>
              )}
              {conn.permissions.reading_streaks && streakDays > 0 && ` · ${streakDays}d streak`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {offlineNotice}
          <span className="text-[11px] text-[#6C565A] tabular-nums">
            {syncedCompletedThisYear} / {state.settings.readingGoalBooks} books
          </span>
          <button
            type="button"
            onClick={onOpenBookshelf}
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#A62435] hover:underline whitespace-nowrap"
          >
            Shelf <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {syncedReadingBooks.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {syncedReadingBooks.slice(0, 3).map((book, idx) => {
            const isAudio = book.format === 'audiobook';
            const pct = isAudio
              ? Math.round(book.audioProgressPct ?? 0)
              : Math.round(
                  book.progressPct ??
                    (book.pagesRead / Math.max(1, book.totalPages)) * 100,
                );
            return (
              <div
                key={book.id}
                className="flex items-center gap-3 rounded-2xl border border-[#EFE5E4] bg-[#FBF9F7] p-3"
              >
                <div className="h-16 w-12 shrink-0 overflow-hidden rounded-md shadow-xs">
                  <BookCoverArt book={book} index={idx} size="sm" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#2B1B1E]">{book.title}</p>
                  <p className="truncate text-[11px] text-[#6C565A]">{book.author}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EBDEDE]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(0, pct))}%`,
                          backgroundColor: isAudio ? '#4A89AA' : '#A62435',
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-[#6C565A] tabular-nums">
                      {Math.min(100, Math.max(0, pct))}%
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenInBooklynn(book.externalBookId, book.deepLinkUrl)}
                    className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#A62435] hover:underline"
                  >
                    Open in Booklynn <ExternalLink className="h-2.5 w-2.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
