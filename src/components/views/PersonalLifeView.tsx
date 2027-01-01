import React, { useEffect, useState } from 'react';
import { Check, Heart, Plus, Sparkles, Trash2 } from 'lucide-react';
import { toLocalDateKey } from '../../utils/dates';

interface BucketItem { id: string; title: string; completed: boolean }
interface MemoryItem { id: string; title: string; note: string; date: string }

const STORAGE_KEY = 'dear-life-personal-life-v1';

export const PersonalLifeView: React.FC = () => {
  const [tab, setTab] = useState<'skincare' | 'bucket' | 'memories'>('skincare');
  const [amDone, setAmDone] = useState(false);
  const [pmDone, setPmDone] = useState(false);
  const [bucket, setBucket] = useState<BucketItem[]>([]);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [bucketTitle, setBucketTitle] = useState('');
  const [memoryTitle, setMemoryTitle] = useState('');
  const [memoryNote, setMemoryNote] = useState('');
  const today = toLocalDateKey();

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      setAmDone(Array.isArray(saved.amDates) && saved.amDates.includes(today));
      setPmDone(Array.isArray(saved.pmDates) && saved.pmDates.includes(today));
      setBucket(Array.isArray(saved.bucket) ? saved.bucket : []);
      setMemories(Array.isArray(saved.memories) ? saved.memories : []);
    } catch {
      setBucket([]);
      setMemories([]);
    }
  }, [today]);

  const save = (patch: Record<string, unknown>) => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, ...patch }));
    } catch {
      // State remains usable for the current session.
    }
  };

  const toggleRoutine = (routine: 'am' | 'pm') => {
    const current = routine === 'am' ? amDone : pmDone;
    const setter = routine === 'am' ? setAmDone : setPmDone;
    setter(!current);
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      const key = routine === 'am' ? 'amDates' : 'pmDates';
      const dates: string[] = Array.isArray(saved[key]) ? saved[key] : [];
      const next = !current ? [...new Set([...dates, today])] : dates.filter((date) => date !== today);
      save({ [key]: next });
    } catch {
      // State remains usable for the current session.
    }
  };

  const addBucket = (event: React.FormEvent) => {
    event.preventDefault();
    if (!bucketTitle.trim()) return;
    const next = [...bucket, { id: `bucket_${Date.now()}`, title: bucketTitle.trim(), completed: false }];
    setBucket(next);
    save({ bucket: next });
    setBucketTitle('');
  };

  const toggleBucket = (id: string) => {
    const next = bucket.map((item) => item.id === id ? { ...item, completed: !item.completed } : item);
    setBucket(next);
    save({ bucket: next });
  };

  const removeBucket = (id: string) => {
    const next = bucket.filter((item) => item.id !== id);
    setBucket(next);
    save({ bucket: next });
  };

  const addMemory = (event: React.FormEvent) => {
    event.preventDefault();
    if (!memoryTitle.trim()) return;
    const next = [{ id: `memory_${Date.now()}`, title: memoryTitle.trim(), note: memoryNote.trim(), date: today }, ...memories];
    setMemories(next);
    save({ memories: next });
    setMemoryTitle('');
    setMemoryNote('');
  };

  const removeMemory = (id: string) => {
    const next = memories.filter((item) => item.id !== id);
    setMemories(next);
    save({ memories: next });
  };

  return (
    <div className="space-y-6 anim-fade-up">
      <div className="personal-life-header rounded-[24px] border border-[#D8CBEA] p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#806F91]">Care for the little things</p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-[#493951]">Personal Sanctuary</h1>
        <p className="mt-1 text-sm text-[#806F91]">Skincare, dreams and memories that belong only to you.</p>
      </div>

      <div className="flex gap-1 rounded-xl border border-[#E8DFF1] bg-white p-1">
        {([
          ['skincare', 'Skincare'],
          ['bucket', 'Dream List'],
          ['memories', 'Memory Album'],
        ] as const).map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`min-h-[42px] flex-1 rounded-lg px-3 text-xs font-bold ${tab === key ? 'bg-[#493951] text-white' : 'text-[#806F91]'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'skincare' && (
        <section className="sheet-card p-5">
          <h2 className="font-display text-lg font-semibold text-[#493951]">Today’s routine</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {([
              ['am', 'Morning care', 'Cleanse · protect · begin gently', amDone],
              ['pm', 'Evening care', 'Cleanse · nourish · rest', pmDone],
            ] as const).map(([key, title, description, done]) => (
              <button key={key} type="button" onClick={() => toggleRoutine(key)} className={`flex min-h-[112px] items-start gap-3 rounded-2xl border p-4 text-left ${done ? 'border-[#A8B9A0] bg-[#EEF3E7]' : 'border-[#E8DFF1] bg-[#FFFDF9]'}`}>
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${done ? 'bg-[#A8B9A0] text-[#493951]' : 'bg-[#E7DCF6] text-[#493951]'}`}>
                  {done ? <Check className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
                </span>
                <span>
                  <span className="block text-sm font-bold text-[#493951]">{title}</span>
                  <span className="mt-1 block text-xs leading-5 text-[#806F91]">{description}</span>
                  <span className="mt-2 block text-xs font-bold text-[#806F91]">{done ? 'Completed today' : 'Mark complete'}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {tab === 'bucket' && (
        <section className="sheet-card p-5">
          <form onSubmit={addBucket} className="flex gap-2">
            <input value={bucketTitle} onChange={(event) => setBucketTitle(event.target.value)} placeholder="A place to go, a skill to learn…" className="min-w-0 flex-1 rounded-xl border border-[#D8CBEA] px-3 py-2.5 text-sm" />
            <button type="submit" className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#493951] px-4 text-sm font-bold text-white"><Plus className="h-4 w-4" /> Add</button>
          </form>
          {bucket.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-[#D8CBEA] p-8 text-center text-sm text-[#806F91]">Add one dream without pressure. Little things grow.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {bucket.map((item) => (
                <div key={item.id} className="flex items-center gap-3 rounded-xl border border-[#E8DFF1] p-3">
                  <button type="button" onClick={() => toggleBucket(item.id)} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${item.completed ? 'bg-[#A8B9A0] text-[#493951]' : 'border border-[#D8CBEA] text-[#806F91]'}`} aria-label={item.completed ? 'Mark dream incomplete' : 'Mark dream completed'}>
                    {item.completed ? <Check className="h-4 w-4" /> : <Heart className="h-4 w-4" />}
                  </button>
                  <span className={`min-w-0 flex-1 text-sm font-bold ${item.completed ? 'text-[#806F91] line-through' : 'text-[#493951]'}`}>{item.title}</span>
                  <button type="button" onClick={() => removeBucket(item.id)} className="grid h-9 w-9 place-items-center rounded-lg text-[#806F91]" aria-label={`Remove ${item.title}`}><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'memories' && (
        <section className="sheet-card p-5">
          <form onSubmit={addMemory} className="grid gap-2 sm:grid-cols-[.7fr_1.3fr_auto]">
            <input value={memoryTitle} onChange={(event) => setMemoryTitle(event.target.value)} placeholder="Memory title" className="rounded-xl border border-[#D8CBEA] px-3 py-2.5 text-sm" />
            <input value={memoryNote} onChange={(event) => setMemoryNote(event.target.value)} placeholder="What made this moment yours?" className="rounded-xl border border-[#D8CBEA] px-3 py-2.5 text-sm" />
            <button type="submit" className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#493951] px-4 text-sm font-bold text-white"><Plus className="h-4 w-4" /> Save</button>
          </form>
          {memories.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-[#D8CBEA] p-8 text-center text-sm text-[#806F91]">Your first ordinary, precious moment can live here.</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {memories.map((memory) => (
                <article key={memory.id} className="relative rounded-2xl border border-[#E8DFF1] bg-[#FFFDF9] p-4">
                  <button type="button" onClick={() => removeMemory(memory.id)} className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-lg text-[#806F91]" aria-label={`Remove ${memory.title}`}><Trash2 className="h-4 w-4" /></button>
                  <p className="pr-8 text-xs font-bold text-[#806F91]">{memory.date}</p>
                  <h3 className="mt-2 font-display text-lg font-semibold text-[#493951]">{memory.title}</h3>
                  {memory.note && <p className="mt-2 text-sm leading-6 text-[#806F91]">{memory.note}</p>}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
