import { dailyActivity } from '../../lib/dailyWellness';
import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Edit3, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { DAILY_PROMPTS } from '../../store/defaults';
import { usePlanner } from '../../store/PlannerContext';
import { JournalEntry, JournalType, MoodLevel } from '../../types/planner';
import { formatReadableDate, formatShortDate, toLocalDateKey } from '../../utils/dates';
import { MOOD_META, MoodFace } from '../illustrations/MoodFace';

const ENTRY_TYPES: { id: JournalType; label: string }[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'gratitude', label: 'Gratitude' },
  { id: 'morning', label: 'Morning' },
  { id: 'evening', label: 'Evening' },
  { id: 'prompt', label: 'Prompt' },
];

export const JournalView: React.FC = () => {
  const {
    state,
    saveJournalEntry,
    deleteJournalEntry,
    removeImportedJournalEntry,
    saveJournalDraft,
    clearJournalDraft,
    saveMood,
  } = usePlanner();
  const today = toLocalDateKey();

  const [selectedDate, setSelectedDate] = useState(today);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<JournalType | 'all'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [good1, setGood1] = useState('');
  const [good2, setGood2] = useState('');
  const [good3, setGood3] = useState('');

  const dayOfYear = Math.floor(
    (new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000,
  );
  const dailyPrompt = DAILY_PROMPTS[dayOfYear % DAILY_PROMPTS.length];

  const draftKey = editingId ? `edit:${editingId}` : `new:${selectedDate}`;
  const savedDraft = state.journalDrafts[draftKey];

  const [type, setType] = useState<JournalType>(savedDraft?.type ?? 'daily');
  const [title, setTitle] = useState(savedDraft?.title ?? '');
  const [content, setContent] = useState(savedDraft?.content ?? '');
  const [tagInput, setTagInput] = useState((savedDraft?.tags ?? []).join(', '));
  const [draftNotice, setDraftNotice] = useState('');

  const activeMood = state.moodLogs[selectedDate];
  const movement = useMemo(() => dailyActivity(state.workouts ?? [], selectedDate), [state.workouts, selectedDate]);

  // Restore draft when switching dates or starting a new entry
  useEffect(() => {
    if (editingId) return;
    const d = state.journalDrafts[`new:${selectedDate}`];
    if (d) {
      setType(d.type);
      setTitle(d.title);
      setContent(d.content);
      setTagInput(d.tags.join(', '));
      setDraftNotice('Draft restored');
    } else {
      setTitle('');
      setContent('');
      setTagInput('');
      setDraftNotice('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate, editingId]);

  // Automatic draft saving so no writing is ever lost
  useEffect(() => {
    if (!title.trim() && !content.trim()) return;
    const timer = window.setTimeout(() => {
      const tags = tagInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      saveJournalDraft({ key: draftKey, type, title, content, tags });
      setDraftNotice('Draft saved locally');
    }, 350);
    return () => window.clearTimeout(timer);
  }, [title, content, tagInput, type, draftKey, saveJournalDraft]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.journalEntries]
      .filter((e) => (filterType === 'all' ? true : e.type === filterType))
      .filter((e) => {
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          e.content.toLowerCase().includes(q) ||
          e.tags.some((t) => t.toLowerCase().includes(q)) ||
          e.date.includes(q)
        );
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [state.journalEntries, filterType, search]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const goodLines = [good1, good2, good3].map((s) => s.trim()).filter(Boolean);
    const composedBody = [
      goodLines.length > 0 ? goodLines.map((l, i) => `${i + 1}. ${l}`).join('\n') : '',
      content.trim(),
    ]
      .filter(Boolean)
      .join('\n\n');

    if (!composedBody && !title.trim()) return;
    const tags = tagInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    saveJournalEntry({
      id: editingId ?? undefined,
      date: selectedDate,
      type: goodLines.length > 0 && !content.trim() ? 'gratitude' : type,
      title: title.trim() || (goodLines.length > 0 ? 'Three good things' : `${ENTRY_TYPES.find((t) => t.id === type)?.label} note`),
      content: composedBody,
      promptUsed: type === 'prompt' ? dailyPrompt : undefined,
      tags,
    });
    clearJournalDraft(draftKey);
    setEditingId(null);
    setTitle('');
    setContent('');
    setTagInput('');
    setGood1('');
    setGood2('');
    setGood3('');
    setDraftNotice('');
  };

  const openEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setSelectedDate(entry.date);
    setType(entry.type);
    setTitle(entry.title);
    setContent(entry.content);
    setTagInput(entry.tags.join(', '));
    setDraftNotice('');
  };

  const startNew = () => {
    setEditingId(null);
    setTitle('');
    setContent('');
    setTagInput('');
    setGood1('');
    setGood2('');
    setGood3('');
    setType('daily');
    setDraftNotice('');
  };

  return (
    <div className="dl-village-journal space-y-8 anim-fade-up">
      {/* Top header */}
      <div className="dl-journal-cover flex flex-wrap items-end justify-between gap-4 rounded-3xl p-5 sm:p-8">
        <div>
          <BookOpen aria-hidden="true" className="mb-3 h-10 w-10 text-[#A99AE8]" />
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#8C767A]">Journal · A little space for yourself</p>
          <h1 className="font-display text-3xl font-semibold text-[#2B1B1E] sm:text-4xl">How are you, really?</h1>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-[#E3D5D7] bg-white px-3 py-2 text-xs text-[#2B1B1E]"
            aria-label="Entry date"
          />
          <button
            type="button"
            onClick={startNew}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#A62435] px-4 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            New entry
          </button>
        </div>
      </div>

      {movement.count > 0 && <section className="sheet-card mx-auto max-w-3xl space-y-2 p-4">
        <h2 className="font-display text-lg font-medium text-[#2B1B1E]">Movement reflection</h2>
        <p className="text-sm text-[#6C565A]">{formatReadableDate(selectedDate)} · {movement.count} recorded {movement.count === 1 ? 'workout' : 'workouts'} · {movement.minutes} active minutes</p>
        <p className="text-sm italic text-[#4E7A61]">How did movement feel today? What would you like to remember about it?</p>
        <p className="text-xs text-[#6C565A]">Optional inspiration for your journal below. Your entries and drafts are never changed by workout updates.</p>
      </section>}
      {/* Calm Daily Check-in Composer (Frame 00:13) */}
      <form onSubmit={handleSave} className="dl-journal-pages sheet-card mx-auto max-w-3xl space-y-6 p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F2E9EA] pb-3">
          <p className="font-display text-lg font-medium text-[#2B1B1E]">
            {editingId ? 'Editing entry' : formatReadableDate(selectedDate)}
          </p>
          {draftNotice && <span className="text-[11px] text-[#4E7A61]">{draftNotice}</span>}
        </div>

        {/* 5 expressive circular mood faces */}
        <div className="space-y-2.5">
          <p className="text-xs font-medium text-[#6C565A]">How are you feeling?</p>
          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-5">
            {([1, 2, 3, 4, 5] as MoodLevel[]).map((lvl) => {
              const selected = activeMood?.mood === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() =>
                    saveMood({
                      date: selectedDate,
                      mood: lvl,
                      energy: activeMood?.energy ?? 7,
                      note: activeMood?.note ?? '',
                    })
                  }
                  aria-pressed={selected}
                  className={`dl-journal-mood flex flex-col items-center gap-1.5 rounded-2xl px-2 py-2 sm:px-3 transition-all ${
                    selected ? 'bg-[#FDF4F5] ring-2 ring-[#A62435]/30' : 'hover:bg-[#FAF5F4]'
                  }`}
                >
                  <MoodFace level={lvl} size={42} selected={selected} />
                  <span className={`text-[11px] ${selected ? 'font-semibold text-[#A62435]' : 'text-[#6C565A]'}`}>
                    {MOOD_META[lvl].label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Energy 1-10 slider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#6C565A]">Energy</span>
            <span className="font-semibold text-[#2B1B1E] tabular-nums">{activeMood?.energy ?? 7} / 10</span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={activeMood?.energy ?? 7}
            onChange={(e) =>
              saveMood({
                date: selectedDate,
                mood: activeMood?.mood ?? 4,
                energy: Number(e.target.value),
                note: activeMood?.note ?? '',
              })
            }
            className="dl-slider w-full"
            aria-label="Energy level"
          />
        </div>

        {/* Three good things lined gratitude prompts */}
        {!editingId && (
          <div className="space-y-2.5">
            <p className="font-display text-base font-medium text-[#2B1B1E]">Three good things</p>
            <div className="space-y-2">
              <input
                type="text"
                value={good1}
                onChange={(e) => setGood1(e.target.value)}
                placeholder="1. Something small that made you smile..."
                className="w-full border-b border-[#EADEDE] bg-transparent py-2 text-sm text-[#2B1B1E] placeholder:text-[#B4A0A2] focus:border-[#A62435] focus:outline-none"
              />
              <input
                type="text"
                value={good2}
                onChange={(e) => setGood2(e.target.value)}
                placeholder="2. Someone you appreciate..."
                className="w-full border-b border-[#EADEDE] bg-transparent py-2 text-sm text-[#2B1B1E] placeholder:text-[#B4A0A2] focus:border-[#A62435] focus:outline-none"
              />
              <input
                type="text"
                value={good3}
                onChange={(e) => setGood3(e.target.value)}
                placeholder="3. Something you did well..."
                className="w-full border-b border-[#EADEDE] bg-transparent py-2 text-sm text-[#2B1B1E] placeholder:text-[#B4A0A2] focus:border-[#A62435] focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Entry type tabs + full writing sheet */}
        <div className="space-y-3 border-t border-[#F2E9EA] pt-4">
          <div className="flex flex-wrap gap-1 rounded-lg bg-[#F5EFEE] p-1 w-fit">
            {ENTRY_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setType(t.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  type === t.id ? 'bg-white text-[#2B1B1E] shadow-xs' : 'text-[#6C565A] hover:text-[#2B1B1E]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {type === 'prompt' && (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#FDF4F5] p-3.5 text-sm text-[#721825]">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#A62435]" />
              <p className="font-display italic leading-relaxed">{dailyPrompt}</p>
            </div>
          )}

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Entry title (optional)"
            className="font-display w-full border-b border-[#EFE6E7] bg-transparent py-1.5 text-lg font-medium text-[#2B1B1E] placeholder:text-[#B9A4A7] focus:border-[#A62435] focus:outline-none"
          />

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={8}
            placeholder="Write freely — Dear, Life..."
            className="dl-journal-writing w-full resize-y rounded-xl border border-[#EFE6E7] bg-[#FBF8F7] p-4 text-[15px] leading-relaxed text-[#2B1B1E] placeholder:text-[#B09B9E] focus:border-[#A62435] focus:bg-white focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Tags (comma-separated, e.g. calm, autumn)"
              className="min-w-[200px] flex-1 rounded-xl border border-[#E3D5D7] px-3 py-2 text-xs text-[#2B1B1E]"
            />
            <div className="flex items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={startNew}
                  className="rounded-xl border border-[#E3D5D7] px-3.5 py-2 text-xs font-medium text-[#6C565A] hover:bg-[#F5EFEE]"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={!title.trim() && !content.trim() && !good1.trim() && !good2.trim() && !good3.trim()}
                className="rounded-xl bg-[#A62435] px-5 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B] disabled:opacity-45"
              >
                {editingId ? 'Update entry' : 'Save entry'}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Archive section: "Things worth keeping" (Frame 00:19) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#8C767A]">Notes</p>
            <h2 className="font-display text-2xl font-semibold text-[#2B1B1E]">Things worth keeping</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#968184]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="w-52 rounded-xl border border-[#E3D5D7] bg-white py-1.5 pl-8 pr-3 text-xs text-[#2B1B1E]"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setFilterType('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                  filterType === 'all' ? 'bg-[#A62435] text-white' : 'bg-[#F5EFEE] text-[#6C565A]'
                }`}
              >
                All
              </button>
              {ENTRY_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterType(t.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    filterType === t.id ? 'bg-[#A62435] text-white' : 'bg-[#F5EFEE] text-[#6C565A]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="sheet-card p-10 text-center">
            <BookOpen className="mx-auto h-6 w-6 text-[#CBBBC0]" />
            <p className="mt-2 text-sm text-[#6C565A]">No notes match yet.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredEntries.map((entry) => (
              <article key={entry.id} className="dl-journal-note sheet-card flex flex-col justify-between p-5 transition-colors hover:border-[#DEC6C9]">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#8C767A] tabular-nums">
                        {formatShortDate(entry.date)} · <span className="capitalize">{entry.type}</span>
                        {entry.source === 'integration' && (
                          <span className="text-[#4A89AA] font-medium"> · Synced from Booklynn</span>
                        )}
                      </p>
                      <h3 className="font-display mt-1 truncate text-lg font-semibold text-[#2B1B1E]">
                        {entry.title}
                      </h3>
                      {entry.source === 'integration' && (entry.bookTitle || entry.pageRef || entry.chapterRef) && (
                        <p className="mt-0.5 text-[11px] text-[#6C565A]">
                          {[
                            entry.bookTitle,
                            entry.bookAuthor ? `by ${entry.bookAuthor}` : '',
                            entry.chapterRef ? `Ch. ${entry.chapterRef}` : '',
                            entry.pageRef ? `p. ${entry.pageRef}` : '',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => openEdit(entry)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE] hover:text-[#2B1B1E]"
                        aria-label={`Edit ${entry.title}`}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          entry.source === 'integration'
                            ? removeImportedJournalEntry(entry.id)
                            : deleteJournalEntry(entry.id)
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#FDF4F5] hover:text-[#A62435]"
                        aria-label={
                          entry.source === 'integration'
                            ? `Remove imported note ${entry.title}`
                            : `Delete ${entry.title}`
                        }
                        title={
                          entry.source === 'integration'
                            ? 'Remove imported Booklynn note'
                            : 'Delete entry'
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2.5 line-clamp-4 whitespace-pre-line border-t border-[#F4ECEC] pt-2.5 text-sm leading-relaxed text-[#4F3B3E]">
                    {entry.content}
                  </p>
                </div>
                {entry.tags.length > 0 && (
                  <p className="mt-3 text-[11px] text-[#8C767A]">
                    {entry.tags.join(' · ')}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
