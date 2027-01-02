import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, Link2, Loader2, Plus, Search, Trash2, Upload } from 'lucide-react';
import { fetchAllBooklynnRecords, type BooklynnSnapshot } from '../../../lib/integrations/client';
import { BookSearchResult, searchOpenLibraryBooks } from '../../../lib/books/searchBooks';
import { BOOKLYNN_FORMAT_LABELS, buildBooklynnDeepLink } from '../../../lib/integrations/booklynnHandler';
import { isSafeImageUrl, uploadPrivateMedia } from '../../../lib/supabase';
import { useAuth } from '../../../store/AuthContext';
import { usePlanner } from '../../../store/PlannerContext';
import { Book, BookStatus } from '../../../types/planner';
import { compressImageFile } from '../../../utils/image';
import { Modal } from '../../shared/Modal';

import { BookCoverArt } from '../../shared/BookCoverArt';
import { packShelfRows, shelfBookWidth, SHELF_BOOK_GAP } from '../../../lib/books/shelfLayout';

const SPINE_COLORS = ['#A62435', '#4E7A61', '#8B5A3C', '#3F4B7A', '#C27B48', '#6E5A7E', '#4A89AA', '#721825'];

function importedSpineColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (Math.imul(31, hash) + id.charCodeAt(i)) >>> 0;
  return SPINE_COLORS[hash % SPINE_COLORS.length];
}

let libraryCache: { key: string; snapshot: BooklynnSnapshot } | null = null;
let cacheGeneration = 0;
function clearLibraryCache() { libraryCache = null; cacheGeneration++; }
if (typeof window !== 'undefined') {
  window.addEventListener('dearlife:before-signout', clearLibraryCache);
  window.addEventListener('dearlife:library-invalidated', clearLibraryCache);
}

interface BookshelfPanelProps {
  onOpenConnectedApps?: () => void;
}

export const BookshelfPanel: React.FC<BookshelfPanelProps> = ({ onOpenConnectedApps }) => {
  const { user, configured } = useAuth();
  const { state, saveBook, deleteBook, updateSettings, pushToast } = usePlanner();
  const [filter, setFilter] = useState<'all' | BookStatus>('all');
  const [editing, setEditing] = useState<Partial<Book> | null>(null);
  const [bookQuery, setBookQuery] = useState('');
  const [searchResults, setSearchResults] = useState<BookSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!editing || editing.id) {
      setSearchResults([]);
      setSearchError(null);
      return;
    }
    const q = bookQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setSearchError(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      const res = await searchOpenLibraryBooks(q, controller.signal);
      if (!controller.signal.aborted) {
        setSearchResults(res.results);
        setSearchError(res.error ?? null);
        setSearching(false);
      }
    }, 360);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [bookQuery, editing]);

  const applySearchResult = (item: BookSearchResult) => {
    setEditing((p) => ({
      ...p,
      title: item.title,
      author: item.author,
      totalPages: item.totalPages,
      isbn: item.isbn,
      coverUrl: item.coverUrl,
      source: 'manual',
    }));
    setBookQuery('');
    setSearchResults([]);
    pushToast({ message: `Selected "${item.title}"`, tone: 'success' });
  };

  const openBooklynnLink = (externalBookId?: string, overrideUrl?: string) => {
    const url = buildBooklynnDeepLink(externalBookId, overrideUrl);
    if (!url) return;
    pushToast({
      message: 'Opening in Booklynn. If the app is not installed on this device, nothing will launch.',
    });
    window.location.href = url;
  };

  const accountKey = configured ? user?.id ?? '' : '';
  const [catalogue, setCatalogue] = useState<{ key: string; snapshot: BooklynnSnapshot | null }>({ key: '', snapshot: null });
  const snapshot = catalogue.key === accountKey && accountKey ? catalogue.snapshot : null;
  const [syncError, setSyncError] = useState<string | null>(null);
  const [loadingCatalogue, setLoadingCatalogue] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let busy = false;
    setSyncError(null);
    if (!accountKey) {
      libraryCache = null;
      setCatalogue({ key: '', snapshot: null });
      setLoadingCatalogue(false);
      return;
    }
    if (libraryCache?.key !== accountKey) libraryCache = null;
    setCatalogue({ key: accountKey, snapshot: libraryCache?.snapshot ?? null });
    setLoadingCatalogue(!libraryCache);
    const refresh = async () => {
      if (busy || cancelled) return;
      if (!navigator.onLine) {
        setLoadingCatalogue(false);
        setSyncError('Offline. Showing available books.');
        return;
      }
      busy = true;
      const generation = cacheGeneration;
      try {
        const result = await fetchAllBooklynnRecords();
        if (cancelled || generation !== cacheGeneration) return;
        if (result.ok && result.data) {
          libraryCache = result.data.link ? { key: accountKey, snapshot: result.data } : null;
          setCatalogue({ key: accountKey, snapshot: result.data });
          setSyncError(null);
        } else setSyncError(result.message);
      } catch {
        if (!cancelled) setSyncError('Could not refresh Booklynn. Please try again.');
      } finally {
        busy = false;
        if (!cancelled) setLoadingCatalogue(false);
      }
    };
    void refresh();
    const refreshVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const timer = window.setInterval(refreshVisible, 30000);
    window.addEventListener('online', refreshVisible);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('online', refreshVisible);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [accountKey]);

  const imported = new Map<string, Book>();
  const rows = [...(snapshot?.records ?? [])].sort((a, b) => a.occurred.localeCompare(b.occurred));
  for (const row of rows) {
    if (!snapshot?.link || row.account !== snapshot.link.account) continue;
    if (!['book', 'reading', 'listening', 'readingProgress', 'audioProgress', 'completion', 'status', 'pages'].includes(row.kind)) continue;
    const d = row.data;
    if (typeof d.bookId !== 'string') continue;
    const id = 'booklynn:' + row.account + ':' + d.bookId;
    const b = imported.get(id) ?? {
      id, title: 'Untitled Booklynn book', author: 'Unknown author', spineColor: importedSpineColor(id),
      status: 'to-read', totalPages: 0, pagesRead: 0, minutesRead: 0, notes: '',
      source: 'booklynn', providerId: 'booklynn', externalBookId: d.bookId,
      format: 'unknown',
    } satisfies Book;
    const book: Book = b;
    if (typeof d.title === 'string') book.title = d.title;
    if (typeof d.author === 'string') book.author = d.author;
    if (typeof d.cover === 'string' && isSafeImageUrl(d.cover)) book.coverUrl = d.cover;
    if (row.kind === 'reading' || row.kind === 'listening') {
      if (book.status === 'to-read') book.status = 'reading';
      if (d.final === true && typeof d.activeSeconds === 'number') {
        if (row.kind === 'reading') book.minutesRead += d.activeSeconds / 60;
        else book.audioDurationMinutes = (book.audioDurationMinutes ?? 0) + d.activeSeconds / 60;
      }
      if (row.kind === 'listening') book.format = 'audiobook';
    }
    if (row.kind === 'pages' && typeof d.pages === 'number') book.pagesRead += d.pages;
    if (row.kind === 'readingProgress' && typeof d.progress === 'number') book.progressPct = d.progress;
    if (row.kind === 'audioProgress' && typeof d.progress === 'number') {
      book.audioProgressPct = d.progress; book.format = 'audiobook';
    }
    if (row.kind === 'status') {
      if (d.status === 'finished') book.status = 'completed';
      else if (d.status === 'reading') book.status = 'reading';
      else if (d.status === 'planned') book.status = 'to-read';
    }
    if (row.kind === 'completion' && d.completed === true) {
      book.status = 'completed'; book.completedAt = row.occurred.slice(0, 10);
    }
    imported.set(id, book);
  }
  const remoteBooks = [...imported.values()];
  const books = snapshot?.link ? [...state.books.filter(b => b.source !== 'booklynn'), ...remoteBooks] : state.books;
  const openBook = (book: Book) => {
    if (book.source === 'booklynn' && snapshot?.link) {
      pushToast({ message: 'Synced from Booklynn. Manage this book in Booklynn.' });
      return;
    }
    setEditing(book);
  };

  const completedBooks = books.filter((b) => b.status === 'completed');
  const displayKey = 'dear-life:bookshelf-display:' + (user?.id ?? 'local');
  const [display, setDisplay] = useState<{ key: string; spines: Record<string, boolean> }>({ key: '', spines: {} });
  useEffect(() => {
    let spines: Record<string, boolean> = {};
    try { spines = JSON.parse(localStorage.getItem(displayKey) || '{}') || {}; } catch { /* storage unavailable */ }
    setDisplay({ key: displayKey, spines });
  }, [displayKey]);
  const isSpine = (book: Book) => display.key === displayKey && Object.hasOwn(display.spines, book.id)
    ? display.spines[book.id] === true : book.status === 'completed';
  const toggleDisplay = (book: Book) => {
    const spines = { ...(display.key === displayKey ? display.spines : {}), [book.id]: !isSpine(book) };
    setDisplay({ key: displayKey, spines });
    try { localStorage.setItem(displayKey, JSON.stringify(spines)); } catch { /* still works in memory */ }
  };
  const totalPagesRead = books.reduce((s, b) => s + b.pagesRead, 0);
  const filtered = filter === 'all' ? books : books.filter((b) => b.status === filter);
  const shelfContentRef = useRef<HTMLDivElement>(null);
  const [shelfWidth, setShelfWidth] = useState(272);
  useEffect(() => {
    const content = shelfContentRef.current;
    if (!content) return;
    const measure = () => {
      if (content.clientWidth > 0) setShelfWidth(content.clientWidth);
    };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(content);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);
  const packedShelves = packShelfRows(filtered, shelfWidth, isSpine);
  const shelves = packedShelves.length > 0 ? packedShelves : [[]];
  const bookIndices = new Map(books.map((book, index) => [book.id, index]));


  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 480, 0.78);
      if (configured && user && navigator.onLine) {
        try {
          const blob = await (await fetch(dataUrl)).blob();
          const uploaded = await uploadPrivateMedia(user.id, blob, 'book-cover');
          if (uploaded?.signedUrl) {
            setEditing((p) => ({ ...p, coverUrl: uploaded.signedUrl }));
            return;
          }
        } catch {
          // Storage bucket migration may not be run yet; fall back safely to compressed data URL
        }
      }
      setEditing((p) => ({ ...p, coverUrl: dataUrl }));
    } catch {
      // ignore unsupported file
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim()) return;
    saveBook({
      id: editing.id,
      title: editing.title.trim(),
      author: editing.author?.trim() || 'Unknown author',
      coverUrl: editing.coverUrl,
      spineColor: editing.spineColor || '#A62435',
      status: editing.status || 'reading',
      totalPages: Math.max(1, Number(editing.totalPages) || 200),
      pagesRead: Math.max(0, Number(editing.pagesRead) || 0),
      minutesRead: Math.max(0, Number(editing.minutesRead) || 0),
      rating: editing.rating,
      startedAt: editing.startedAt,
      completedAt: editing.completedAt,
      notes: editing.notes || '',
      source: editing.source ?? 'manual',
      providerId: editing.providerId,
      externalBookId: editing.externalBookId,
      isbn: editing.isbn,
      format: editing.format,
      deepLinkUrl: editing.deepLinkUrl,
      progressPct: editing.progressPct,
      audioProgressPct: editing.audioProgressPct,
      audioDurationMinutes: editing.audioDurationMinutes,
      lastSyncedAt: editing.lastSyncedAt,
    });
    setEditing(null);
    setBookQuery('');
    setSearchResults([]);
  };

  return (
    <div className="dl-village-library min-w-0 space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2B1B1E]">My bookshelves</h2>
          <p className="text-xs text-[#6C565A] tabular-nums">
            {completedBooks.length} finished of {state.settings.readingGoalBooks} goal · {totalPagesRead.toLocaleString()} pages on these shelves
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {onOpenConnectedApps && (
            <button
              type="button"
              onClick={() => {
                updateSettings({ readingSource: 'booklynn' });
                onOpenConnectedApps();
              }}
              className="inline-flex min-h-[44px] flex-1 justify-center items-center gap-1.5 sm:flex-none rounded-xl border border-[#DFB8BA] bg-white px-3.5 py-2 text-xs font-medium text-[#2B1B1E] hover:bg-[#FDF4F5] whitespace-nowrap"
            >
              <Link2 className="h-3.5 w-3.5 text-[#4A89AA]" />
              Connect Booklynn
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setBookQuery('');
              setSearchResults([]);
              setSearchError(null);
              setEditing({
                title: '',
                author: '',
                spineColor: SPINE_COLORS[state.books.length % SPINE_COLORS.length],
                status: 'reading',
                totalPages: 280,
                pagesRead: 0,
                minutesRead: 0,
                notes: '',
                source: 'manual',
              });
            }}
            className="inline-flex min-h-[44px] flex-1 justify-center items-center gap-1.5 sm:flex-none rounded-xl bg-[#A62435] px-4 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add book
          </button>
        </div>
      </div>

      {loadingCatalogue && !snapshot && <p role="status" className="flex items-center gap-2 text-xs"><Loader2 className="h-4 w-4 animate-spin" /> Loading Booklynn library…</p>}
      {syncError && <p role="alert" className="text-xs text-[#A62435]">{syncError}</p>}
      {snapshot?.link && <p className="text-xs">Booklynn connected · {remoteBooks.length} synced books · {Math.round(remoteBooks.reduce((n, b) => n + b.minutesRead, 0))} min read · {Math.round(remoteBooks.reduce((n, b) => n + (b.audioDurationMinutes ?? 0), 0))} min listened</p>}
      {/* Filter tabs */}
      <div className="dl-library-tabs flex flex-wrap gap-1 rounded-lg bg-[#F3EAEB] p-1 w-fit">
        {([
          ['all', 'All'],
          ['reading', 'Reading'],
          ['completed', 'Completed'],
          ['to-read', 'To read'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            aria-pressed={filter === key}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              filter === key ? 'bg-white text-[#2B1B1E] shadow-xs' : 'text-[#6C565A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Every responsive shelf has its own wooden ledge. */}
      <div className="min-w-0 space-y-3">
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-[#6C565A]">
          <p>{filtered.length} {filtered.length === 1 ? 'book' : 'books'} · {shelves.length} {shelves.length === 1 ? 'shelf' : 'shelves'}</p>
          <p>Tap any book to switch cover or spine</p>
        </div>
        {shelves.map((row, rowIndex) => (
          <section key={rowIndex} aria-label={'Bookshelf ' + (rowIndex + 1)}
            className="dl-library-shelf min-w-0 overflow-hidden rounded-[20px] border border-[#754650] bg-gradient-to-b from-[#925F6B] via-[#754650] to-[#51313D] text-[#F9EFEA] shadow-md">
            <div className="px-3 pt-3 sm:px-6 sm:pt-4">
              <div ref={rowIndex === 0 ? shelfContentRef : undefined}
                className="flex min-w-0 min-h-[196px] items-end sm:min-h-[208px]"
                style={{ gap: SHELF_BOOK_GAP }}>
                {row.length === 0 && <p className="pb-8 text-sm text-[#F1DCE1]">{books.length ? 'No books in this category.' : loadingCatalogue ? 'Loading your books…' : syncError ? 'Booklynn is unavailable. Your existing books are safe.' : 'Add or sync books to fill your shelves.'}</p>}
                {row.map((book) => {
                  const spine = isSpine(book);
                  return (
                    <button key={book.id} type="button" onClick={() => toggleDisplay(book)}
                      aria-label={book.title + (spine ? ': show cover' : ': show spine')}
                      aria-pressed={spine}
                      title={book.title + ' by ' + book.author}
                      className="relative flex h-48 shrink-0 flex-col items-center justify-between overflow-hidden rounded-t-[5px] border border-white/15 text-white shadow-md motion-reduce:transition-none sm:h-52"
                      style={{ width: shelfBookWidth(spine, shelfWidth), backgroundColor: book.spineColor }}>
                      {spine ? <>
                        <span className="mt-3 h-1 w-6 rounded-full bg-[#FCE09B]/60" />
                        <span className="max-h-[150px] overflow-hidden text-center text-[11px] font-medium" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>{book.title}</span>
                        <span className="mb-3 h-1 w-6 rounded-full bg-[#FCE09B]/60" />
                      </> : <BookCoverArt book={book} index={bookIndices.get(book.id) ?? 0} size="lg" />}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="h-4 w-full border-t-2 border-[#D5A4AD] bg-gradient-to-b from-[#A76F7D] to-[#784653]" />
            <div className="h-2 w-full bg-[#422632]" />
          </section>
        ))}
      </div>

      {/* Books list */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((book) => {
          const pct = Math.min(100, Math.round(book.progressPct ?? (book.totalPages > 0 ? book.pagesRead / book.totalPages * 100 : 0)));
          return (
            <button
              key={book.id}
              type="button"
              onClick={() => openBook(book)}
              className="sheet-card flex flex-col p-4 text-left transition-colors hover:border-[#DFC6C9]"
            >
              <div className="flex items-start gap-3">
                <div
                  className="flex h-14 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md text-white"
                  style={{ backgroundColor: book.spineColor }}
                >
                  {book.coverUrl && isSafeImageUrl(book.coverUrl) ? (
                    <img loading="lazy" decoding="async" src={book.coverUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <BookOpen className="h-4 w-4 opacity-85" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-semibold text-[#2B1B1E]">{book.title}</p>
                  <p className="truncate text-xs text-[#6C565A]">{book.author}</p>
                  <p className="mt-1 text-[11px] capitalize text-[#8C767A]">
                    {book.status.replace('-', ' ')}
                    {book.completedAt ? ` · Finished ${book.completedAt}` : ''}
                    {book.source === 'booklynn' && (
                      <span className="normal-case text-[#A62435]"> · Booklynn</span>
                    )}
                    {book.format && book.format !== 'unknown' && (
                      <span className="normal-case"> · {BOOKLYNN_FORMAT_LABELS[book.format]}</span>
                    )}
                  </p>
                </div>
              </div>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[11px] text-[#6C565A] tabular-nums">
                  <span>
                    {book.format === 'audiobook'
                      ? `${book.audioDurationMinutes ?? 0} min listened`
                      : book.totalPages > 0 ? `${book.pagesRead} / ${book.totalPages} pages` : `${book.pagesRead} pages recorded`}
                  </span>
                  <span>
                    {book.format === 'audiobook' ? `${Math.round(book.audioProgressPct ?? 0)}%` : `${pct}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F2E9EA]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${book.format === 'audiobook' ? Math.round(book.audioProgressPct ?? 0) : pct}%`,
                      backgroundColor: book.spineColor,
                    }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Add/Edit Book Modal */}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit book' : 'Add book'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!editing?.id && (
            <div className="space-y-2 rounded-xl border border-[#EFE5E4] bg-[#FBF8F7] p-3">
              <label className="block text-[11px] font-medium text-[#6C565A]">
                Find a book automatically (optional) or enter details below
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#968184]" />
                <input
                  type="search"
                  value={bookQuery}
                  onChange={(e) => setBookQuery(e.target.value)}
                  placeholder="Search by title, author, or ISBN..."
                  className="w-full rounded-lg border border-[#E3D5D7] bg-white py-2 pl-8 pr-8 text-xs text-[#2B1B1E] focus:border-[#A62435] focus:outline-none"
                />
                {searching && (
                  <Loader2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#A62435]" />
                )}
              </div>
              {searchError && <p className="text-[11px] text-[#8B1C2B]">{searchError}</p>}
              {searchResults.length > 0 && (
                <ul className="max-h-52 divide-y divide-[#EFE5E4] overflow-y-auto rounded-lg border border-[#E8DDDE] bg-white">
                  {searchResults.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => applySearchResult(item)}
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-[#FDF4F5]"
                      >
                        <div className="h-10 w-7 shrink-0 overflow-hidden rounded bg-[#F3EAEB]">
                          {item.coverUrl && isSafeImageUrl(item.coverUrl) ? (
                            <img src={item.coverUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#968184]">
                              <BookOpen className="h-3 w-3" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#2B1B1E]">{item.title}</p>
                          <p className="truncate text-[11px] text-[#6C565A] tabular-nums">
                            {item.author}
                            {item.year ? ` · ${item.year}` : ''}
                            {` · ${item.totalPages}p`}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Title</label>
              <input
                type="text"
                value={editing?.title ?? ''}
                onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                required
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Author</label>
              <input
                type="text"
                value={editing?.author ?? ''}
                onChange={(e) => setEditing((p) => ({ ...p, author: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Status</label>
              <select
                value={editing?.status ?? 'reading'}
                onChange={(e) => setEditing((p) => ({ ...p, status: e.target.value as BookStatus }))}
                className="w-full rounded-lg border border-[#E3D5D7] bg-white px-2.5 py-2 text-sm"
              >
                <option value="reading">Reading</option>
                <option value="completed">Completed</option>
                <option value="to-read">To read</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Pages read</label>
              <input
                type="number"
                min={0}
                value={editing?.pagesRead ?? 0}
                onChange={(e) => setEditing((p) => ({ ...p, pagesRead: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Total pages</label>
              <input
                type="number"
                min={1}
                value={editing?.totalPages ?? 250}
                onChange={(e) => setEditing((p) => ({ ...p, totalPages: Number(e.target.value) }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <label className="mb-1.5 block text-xs text-[#6C565A]">Spine color</label>
              <div className="flex gap-1.5">
                {SPINE_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setEditing((p) => ({ ...p, spineColor: hex }))}
                    className={`h-6 w-6 rounded-full border-2 ${editing?.spineColor === hex ? 'border-[#2B1B1E]' : 'border-transparent'}`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E3D5D7] px-3 py-2 text-xs font-medium text-[#2B1B1E] hover:bg-[#F5EFEE]">
              <Upload className="h-3.5 w-3.5" />
              Upload cover
              <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
            </label>
          </div>

          <textarea
            value={editing?.notes ?? ''}
            onChange={(e) => setEditing((p) => ({ ...p, notes: e.target.value }))}
            rows={2}
            placeholder="Favorite passage or reflection..."
            className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
          />

          {editing?.source === 'booklynn' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFE5E4] bg-[#FBF8F7] px-3.5 py-2.5 text-xs">
              <div className="text-[#6C565A]">
                <span className="font-medium text-[#2B1B1E]">Synced from Booklynn</span>
                {editing.isbn && <span> · ISBN {editing.isbn}</span>}
                {editing.format && <span> · {BOOKLYNN_FORMAT_LABELS[editing.format]}</span>}
              </div>
              <button
                type="button"
                onClick={() => openBooklynnLink(editing.externalBookId, editing.deepLinkUrl)}
                className="inline-flex items-center gap-1 font-medium text-[#A62435] hover:underline"
              >
                Open in Booklynn <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {editing?.id ? (
              <button
                type="button"
                onClick={() => {
                  deleteBook(editing.id!);
                  setEditing(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#A62435]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-[#E3D5D7] px-4 py-2 text-sm text-[#6C565A]">
                Cancel
              </button>
              <button type="submit" className="rounded-lg bg-[#A62435] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B]">
                Save book
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
