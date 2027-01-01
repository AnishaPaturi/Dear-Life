import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Check, Pill, Plus, Sparkles, Sun, Trash2 } from 'lucide-react';
import { toLocalDateKey } from '../../utils/dates';

interface Medication {
  id: string;
  name: string;
  dose: string;
  time: string;
  active: boolean;
  takenDates: string[];
}

const STORAGE_KEY = 'dear-life-sanctuary-v1';

export const SanctuaryView: React.FC = () => {
  const [tab, setTab] = useState<'devotional' | 'mythology' | 'medication'>('devotional');
  const [medications, setMedications] = useState<Medication[]>([]);
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [time, setTime] = useState('08:00');
  const [devotionalComplete, setDevotionalComplete] = useState(false);
  const today = toLocalDateKey();

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      setMedications(Array.isArray(saved.medications) ? saved.medications : []);
      setDevotionalComplete(Array.isArray(saved.devotionalDates) && saved.devotionalDates.includes(today));
    } catch {
      setMedications([]);
    }
  }, [today]);

  const persist = (nextMedications: Medication[], devotionalDates?: string[]) => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...saved,
        medications: nextMedications,
        devotionalDates: devotionalDates ?? (saved.devotionalDates ?? []),
      }));
    } catch {
      // Storage can be unavailable in private browsing contexts.
    }
  };

  const toggleDevotional = () => {
    setDevotionalComplete((current) => {
      const next = !current;
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        const dates: string[] = Array.isArray(saved.devotionalDates) ? saved.devotionalDates : [];
        const nextDates = next ? [...new Set([...dates, today])] : dates.filter((date) => date !== today);
        persist(medications, nextDates);
      } catch {
        // State remains usable for the current session.
      }
      return next;
    });
  };

  const addMedication = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    const next = [...medications, {
      id: `med_${Date.now()}`,
      name: name.trim(),
      dose: dose.trim(),
      time,
      active: true,
      takenDates: [],
    }];
    setMedications(next);
    persist(next);
    setName('');
    setDose('');
  };

  const toggleTaken = (id: string) => {
    const next = medications.map((medication) => {
      if (medication.id !== id) return medication;
      const taken = medication.takenDates.includes(today);
      return {
        ...medication,
        takenDates: taken
          ? medication.takenDates.filter((date) => date !== today)
          : [...medication.takenDates, today],
      };
    });
    setMedications(next);
    persist(next);
  };

  const removeMedication = (id: string) => {
    const next = medications.filter((medication) => medication.id !== id);
    setMedications(next);
    persist(next);
  };

  const dueCount = useMemo(
    () => medications.filter((medication) => medication.active && !medication.takenDates.includes(today)).length,
    [medications, today],
  );

  return (
    <div className="space-y-6 anim-fade-up">
      <div className="sanctuary-header flex flex-wrap items-end justify-between gap-4 rounded-[24px] border border-[#D8CBEA] p-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#806F91]">A moment of devotion</p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#493951]">Sacred Sanctuary</h1>
          <p className="mt-1 text-sm text-[#806F91]">Prayer, reflection, mythology and caring for your medicines.</p>
        </div>
        <div className="flex gap-1 rounded-xl bg-white/70 p-1">
          {([
            ['devotional', 'Devotion'],
            ['mythology', 'Mythology'],
            ['medication', 'Medication'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-lg px-3 py-2 text-xs font-bold ${tab === key ? 'bg-[#493951] text-white' : 'text-[#806F91]'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'devotional' && (
        <div className="grid gap-5 lg:grid-cols-[1.4fr_.6fr]">
          <section className="sheet-card devotional-card p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#A17A45]">Today’s reflection</p>
                <h2 className="mt-2 font-display text-3xl font-semibold text-[#493951]">Strength can be gentle.</h2>
              </div>
              <Sun className="h-8 w-8 text-[#D6B36A]" />
            </div>
            <blockquote className="mt-6 border-l-2 border-[#D6B36A] pl-5 font-display text-lg leading-8 text-[#493951]">
              Hanuman reminds us that courage is most beautiful when it protects, serves and remains humble.
            </blockquote>
            <p className="mt-5 text-sm leading-6 text-[#806F91]">
              Pause for one quiet minute. Place both feet on the ground, soften your shoulders, and choose one kind action for today.
            </p>
            <button
              type="button"
              onClick={toggleDevotional}
              className={`mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-bold ${devotionalComplete ? 'bg-[#A8B9A0] text-[#493951]' : 'bg-[#493951] text-white'}`}
            >
              {devotionalComplete ? <Check className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
              {devotionalComplete ? 'Reflection completed' : 'Complete today’s reflection'}
            </button>
          </section>
          <aside className="sheet-card p-5">
            <h3 className="font-display text-lg font-semibold text-[#493951]">Sacred routine</h3>
            <div className="mt-4 space-y-3 text-sm">
              {['Pause and breathe', 'Read the daily reflection', 'Choose one quiet action'].map((item, index) => (
                <div key={item} className="flex items-center gap-3 rounded-xl bg-[#FFF8EF] p-3">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-[#E7DCF6] text-xs font-bold text-[#493951]">{index + 1}</span>
                  <span className="text-[#493951]">{item}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {tab === 'mythology' && (
        <article className="sheet-card mythology-card p-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9A6D86]">One story, one little wisdom</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-[#493951]">The lantern that stayed lit</h2>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-[#806F91]">
            In an original reflection for the sanctuary, a traveler carried a small lantern through a dark forest. The light did not remove every shadow. It simply revealed the next few safe steps. When the traveler worried that the lantern was too small, a companion replied: “A clear step is enough for a clear next step.”
          </p>
          <div className="mt-6 rounded-2xl border border-[#E2D7ED] bg-[#F7F1FF] p-5">
            <p className="font-display text-lg text-[#493951]">Little wisdom</p>
            <p className="mt-2 text-sm text-[#806F91]">You do not need to illuminate your entire future to move gently through today.</p>
          </div>
        </article>
      )}

      {tab === 'medication' && (
        <div className="grid gap-5 lg:grid-cols-[.75fr_1.25fr]">
          <section className="sheet-card p-5">
            <h2 className="font-display text-lg font-semibold text-[#493951]">Add medication</h2>
            <form onSubmit={addMedication} className="mt-4 space-y-3">
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Medication name" className="w-full rounded-xl border border-[#D8CBEA] px-3 py-2.5 text-sm" required />
              <input value={dose} onChange={(event) => setDose(event.target.value)} placeholder="Dose, if needed" className="w-full rounded-xl border border-[#D8CBEA] px-3 py-2.5 text-sm" />
              <label className="block text-xs font-bold text-[#806F91]">
                Reminder time
                <input type="time" value={time} onChange={(event) => setTime(event.target.value)} className="mt-1 block w-full rounded-xl border border-[#D8CBEA] px-3 py-2.5 text-sm" />
              </label>
              <button type="submit" className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#493951] text-sm font-bold text-white">
                <Plus className="h-4 w-4" /> Add medication
              </button>
            </form>
          </section>

          <section className="sheet-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#493951]">Today’s medicines</h2>
              <span className="rounded-full bg-[#E7DCF6] px-3 py-1 text-xs font-bold text-[#493951]">{dueCount} pending</span>
            </div>
            {medications.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-[#D8CBEA] p-8 text-center">
                <Pill className="mx-auto h-7 w-7 text-[#B9A3E3]" />
                <p className="mt-3 text-sm text-[#806F91]">No medications added. You remain in control of every entry.</p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {medications.map((medication) => {
                  const taken = medication.takenDates.includes(today);
                  return (
                    <div key={medication.id} className="flex items-center gap-3 rounded-xl border border-[#E8DFF1] p-3">
                      <button type="button" onClick={() => toggleTaken(medication.id)} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${taken ? 'bg-[#A8B9A0] text-[#493951]' : 'border border-[#D8CBEA] text-[#806F91]'}`} aria-label={taken ? 'Mark as not taken' : 'Mark as taken'}>
                        {taken ? <Check className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#493951]">{medication.name}</p>
                        <p className="text-xs text-[#806F91]">{medication.dose || 'Dose not specified'} · {medication.time}</p>
                      </div>
                      <button type="button" onClick={() => removeMedication(medication.id)} className="grid h-9 w-9 place-items-center rounded-lg text-[#806F91]" aria-label={`Remove ${medication.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
