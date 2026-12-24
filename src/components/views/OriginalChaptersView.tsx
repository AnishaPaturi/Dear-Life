import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useCloudRecord } from '../../hooks/useCloudRecord';
import { toLocalDateKey } from '../../utils/dates';

type ChapterKey =
  | 'period'
  | 'skincare'
  | 'body'
  | 'eating'
  | 'income'
  | 'brain'
  | 'bucket'
  | 'home'
  | 'fitness'
  | 'notes';

const CHAPTER_TABS: { id: ChapterKey; label: string }[] = [
  { id: 'period', label: 'Period Tracker' },
  { id: 'skincare', label: 'Skincare' },
  { id: 'body', label: 'Body Tracker' },
  { id: 'eating', label: 'Healthy Eating' },
  { id: 'income', label: 'Income' },
  { id: 'brain', label: 'Brain Dump' },
  { id: 'bucket', label: 'Bucket List' },
  { id: 'home', label: 'Home Routine' },
  { id: 'fitness', label: 'Fitness' },
  { id: 'notes', label: 'Notes' },
];

const PeriodPanel: React.FC<{ year: number }> = ({ year }) => {
  type Data = {
    days: Record<string, { flow?: string; symptoms?: string[]; mood?: string[]; care?: string[]; notes?: string }>;
    months: Record<string, { start?: string; length?: string }>;
  };
  const { value, update, ready } = useCloudRecord<Data>('period-tracker:v1', { days: {}, months: {} }, year);
  const [date, setDate] = useState(toLocalDateKey());
  const entry = value.days[date] || {};
  const symptoms = ['Cramps', 'Bloating', 'Headache', 'Fatigue', 'Backache', 'Nausea', 'Mood swings'];
  const careList = ['Heat pad', 'Herbal tea', 'Extra rest', 'Gentle stretch', 'Hydration', 'Early sleep'];

  const toggleItem = (field: 'symptoms' | 'care', item: string) => {
    const cur = entry[field] || [];
    const next = cur.includes(item) ? cur.filter((x) => x !== item) : [...cur, item];
    update((old) => ({ ...old, days: { ...old.days, [date]: { ...old.days[date], [field]: next } } }));
  };

  return (
    <div className="dl-village-chapter sheet-card space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#3A1518]">Period Tracker</h2>
          <p className="text-xs text-[#8C6A6D]">Record your cycle, symptoms and daily care.</p>
        </div>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-[#DFB8BA] px-3 py-1.5 text-xs" />
      </div>
      {!ready ? (
        <p className="text-xs text-[#8C6A6D]">Loading cycle records…</p>
      ) : (
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-[#6C4B4F]">Flow</p>
            <div className="flex flex-wrap gap-2">
              {['Light', 'Medium', 'Heavy', 'Spotting', 'None'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => update((old) => ({ ...old, days: { ...old.days, [date]: { ...old.days[date], flow: f } } }))}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${entry.flow === f ? 'border-[#9E1B24] bg-[#9E1B24] text-white' : 'border-[#DFB8BA] text-[#6C4B4F]'}`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-[#6C4B4F]">Symptoms</p>
            <div className="flex flex-wrap gap-2">
              {symptoms.map((s) => {
                const active = (entry.symptoms || []).includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleItem('symptoms', s)}
                    className={`rounded-lg border px-3 py-1.5 text-xs ${active ? 'border-[#9E1B24] bg-[#F9ECEB] font-medium text-[#9E1B24]' : 'border-[#DFB8BA] text-[#6C4B4F]'}`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-[#6C4B4F]">Gentle care</p>
            <div className="flex flex-wrap gap-2">
              {careList.map((c) => {
                const active = (entry.care || []).includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleItem('care', c)}
                    className={`rounded-lg border px-3 py-1.5 text-xs ${active ? 'border-[#5B7334] bg-[#EEF3E7] font-medium text-[#3F5321]' : 'border-[#DFB8BA] text-[#6C4B4F]'}`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
          <textarea
            value={entry.notes || ''}
            onChange={(e) => update((old) => ({ ...old, days: { ...old.days, [date]: { ...old.days[date], notes: e.target.value } } }))}
            rows={2}
            placeholder="Cycle notes…"
            className="w-full rounded-lg border border-[#DFB8BA] px-3 py-2 text-sm"
          />
        </div>
      )}
    </div>
  );
};

const SkincarePanel: React.FC<{ year: number }> = ({ year }) => {
  type Data = { checks: Record<string, boolean>; notes: Record<string, string>; routine?: {id:string; label:string; archived?:boolean}[] };
  const { value, update, ready } = useCloudRecord<Data>('skincare:v1', { checks: {}, notes: {} }, year);
  const [date, setDate] = useState(toLocalDateKey());
  const defaults = [
    'AM cleanse', 'AM tone (optional)', 'AM serum (optional)', 'AM moisturize', 'AM sunscreen',
    'PM remove makeup / SPF', 'PM cleanse', 'PM serum (optional)', 'PM moisturize', 'PM lip care',
    'Drink water', 'Get enough sleep', 'Eat well & stay active',
  ];
  const tasks = value.routine ?? defaults.map((label,i)=>({id:String(i),label,archived:false}));
  const [newStep,setNewStep] = useState('');
  const [editing,setEditing] = useState(false);
  return (
    <div className="dl-village-chapter sheet-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#3A1518]">Skincare Tracker</h2>
          <p className="text-xs text-[#8C6A6D]">Track your morning and evening routine.</p>
        </div>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-[#DFB8BA] px-3 py-1.5 text-xs" />
      </div>
      <button type="button" disabled={!ready} className="rounded-lg border px-3 py-2" onClick={()=>setEditing(!editing)}>{editing?'Finish editing':'Edit routine'}</button>
      {editing && <form className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();if(!newStep.trim())return;const item={id:crypto.randomUUID(),label:newStep.trim()};update(old=>({...old,routine:[...(old.routine??tasks),item]}));setNewStep('');}}><input aria-label="New routine step" value={newStep} onChange={e=>setNewStep(e.target.value)} className="min-w-0 flex-1 rounded-lg border p-2" placeholder="New skincare step"/><button className="rounded-lg border px-3">Add</button></form>}
      <div className="grid gap-2 sm:grid-cols-2">
        {tasks.filter(t=>!t.archived).map(t => {
          const k = `${date}:${t.id}`;
          const done = !!value.checks[k];
          return editing ? <div key={t.id} className="flex gap-2"><input aria-label={'Rename '+t.label} defaultValue={t.label} onBlur={e=>{const label=e.target.value.trim();if(label)update(old=>({...old,routine:(old.routine??tasks).map(x=>x.id===t.id?{...x,label}:x)}));}} className="min-w-0 flex-1 rounded-lg border p-2"/><button type="button" className="rounded-lg border px-2" onClick={()=>update(old=>({...old,routine:(old.routine??tasks).map(x=>x.id===t.id?{...x,archived:true}:x)}))}>Remove</button></div> : (
            <button
              key={t.id}
              type="button"
              onClick={() => update((old) => ({ ...old, checks: { ...old.checks, [k]: !old.checks[k] } }))}
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm ${done ? 'border-[#9E1B24] bg-[#F9ECEB] text-[#7A1219]' : 'border-[#EED8D9] text-[#3A1518]'}`}
            >
              <span className={`flex h-5 w-5 items-center justify-center rounded border ${done ? 'border-[#9E1B24] bg-[#9E1B24] text-white' : 'border-[#DFB8BA]'}`}>
                {done && <Check className="h-3 w-3" />}
              </span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
      <textarea
        value={value.notes[date] || ''}
        onChange={(e) => update((old) => ({ ...old, notes: { ...old.notes, [date]: e.target.value } }))}
        rows={2}
        placeholder="Skin notes or products tried…"
        className="w-full rounded-lg border border-[#DFB8BA] px-3 py-2 text-sm"
      />
    </div>
  );
};

const BodyPanel: React.FC<{ year: number }> = ({ year }) => {
  type Fields = Record<string, string>;
  const { value, update } = useCloudRecord<Record<string, Fields>>('body-tracker:v1', {}, year);
  const [date, setDate] = useState(toLocalDateKey());
  const d = value[date] || {};
  const setField = (k: string, v: string) =>
    update((old) => ({ ...old, [date]: { ...old[date], [k]: v } }));
  const fields = [
    ['weight', 'Weight'], ['waist', 'Waist'], ['hips', 'Hips'],
    ['chest', 'Chest'], ['energy', 'Energy note'], ['notes', 'Reflection'],
  ];
  return (
    <div className="dl-village-chapter sheet-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#3A1518]">Body Tracker</h2>
          <p className="text-xs text-[#8C6A6D]">Record measurements and personal reflections.</p>
        </div>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-[#DFB8BA] px-3 py-1.5 text-xs" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map(([k, label]) => (
          <div key={k}>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">{label}</label>
            <input
              type="text"
              value={d[k] || ''}
              onChange={(e) => setField(k, e.target.value)}
              className="w-full rounded-lg border border-[#DFB8BA] px-3 py-2 text-sm"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const HealthyEatingPanel: React.FC<{ year: number }> = ({ year }) => {
  type Entry = { meals?: Record<string, string>; habits?: string[]; colors?: string[]; notes?: string };
  const { value, update } = useCloudRecord<Record<string, Entry>>('healthy-eating:v1', {}, year);
  const [date, setDate] = useState(toLocalDateKey());
  const d = value[date] || {};
  const habits = ['Ate vegetables', 'Ate fruits', 'Drank enough water', 'Ate whole foods', 'Limited sugary drinks', 'Mindful portions', 'Planned meals'];
  const colors = ['Red', 'Orange / yellow', 'Green', 'Blue / purple', 'White / brown'];

  const toggleArr = (field: 'habits' | 'colors', item: string) => {
    const cur = d[field] || [];
    const next = cur.includes(item) ? cur.filter((x) => x !== item) : [...cur, item];
    update((old) => ({ ...old, [date]: { ...old[date], [field]: next } }));
  };

  return (
    <div className="dl-village-chapter sheet-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#3A1518]">Healthy Eating</h2>
          <p className="text-xs text-[#8C6A6D]">Synced directly to original key <code>healthy-eating:v1</code></p>
        </div>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-[#DFB8BA] px-3 py-1.5 text-xs" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {['Breakfast', 'Lunch', 'Dinner', 'Snacks'].map((meal) => (
          <div key={meal}>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">{meal}</label>
            <input
              type="text"
              value={d.meals?.[meal] || ''}
              onChange={(e) =>
                update((old) => ({
                  ...old,
                  [date]: { ...old[date], meals: { ...(old[date]?.meals || {}), [meal]: e.target.value } },
                }))
              }
              className="w-full rounded-lg border border-[#DFB8BA] px-3 py-2 text-sm"
            />
          </div>
        ))}
      </div>
      <div>
        <p className="mb-2 text-xs font-medium text-[#6C4B4F]">Nourishing habits</p>
        <div className="flex flex-wrap gap-2">
          {habits.map((h) => {
            const on = (d.habits || []).includes(h);
            return (
              <button
                key={h}
                type="button"
                onClick={() => toggleArr('habits', h)}
                className={`rounded-lg border px-3 py-1.5 text-xs ${on ? 'border-[#5B7334] bg-[#EEF3E7] text-[#3F5321] font-medium' : 'border-[#DFB8BA] text-[#6C4B4F]'}`}
              >
                {h}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-medium text-[#6C4B4F]">Eat the rainbow</p>
        <div className="flex flex-wrap gap-2">
          {colors.map((c) => {
            const on = (d.colors || []).includes(c);
            return (
              <button
                key={c}
                type="button"
                onClick={() => toggleArr('colors', c)}
                className={`rounded-lg border px-3 py-1.5 text-xs ${on ? 'border-[#9E1B24] bg-[#F9ECEB] text-[#9E1B24] font-medium' : 'border-[#DFB8BA] text-[#6C4B4F]'}`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const IncomePanel: React.FC<{ year: number }> = ({ year }) => {
  type MonthRec = { income?: string; categories?: Record<string, string>; notes?: string };
  const { value, update } = useCloudRecord<Record<string, MonthRec>>('income-planner:v1', {}, year);
  const [month, setMonth] = useState(String(new Date().getMonth() + 1).padStart(2, '0'));
  const mKey = `${year}-${month}`;
  const rec = value[mKey] || {};
  const cats = ['Needs', 'Wants', 'Savings', 'Investments', 'Giving / Charity', 'Other'];
  return (
    <div className="dl-village-chapter sheet-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#3A1518]">Income Planner</h2>
          <p className="text-xs text-[#8C6A6D]">Synced directly to original key <code>income-planner:v1</code></p>
        </div>
        <select value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border border-[#DFB8BA] bg-white px-3 py-1.5 text-xs">
          {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m, i) => (
            <option key={m} value={m}>
              {new Date(year, i, 1).toLocaleString(undefined, { month: 'long' })} {year}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">Monthly income</label>
        <input
          type="text"
          value={rec.income || ''}
          onChange={(e) => update((old) => ({ ...old, [mKey]: { ...old[mKey], income: e.target.value } }))}
          placeholder="Total income"
          className="w-full rounded-lg border border-[#DFB8BA] px-3 py-2 text-sm tabular-nums"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cats.map((c) => (
          <div key={c}>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">{c}</label>
            <input
              type="text"
              value={rec.categories?.[c] || ''}
              onChange={(e) =>
                update((old) => ({
                  ...old,
                  [mKey]: { ...old[mKey], categories: { ...(old[mKey]?.categories || {}), [c]: e.target.value } },
                }))
              }
              placeholder="Amount"
              className="w-full rounded-lg border border-[#DFB8BA] px-3 py-2 text-sm tabular-nums"
            />
          </div>
        ))}
      </div>
      <textarea
        value={rec.notes || ''}
        onChange={(e) => update((old) => ({ ...old, [mKey]: { ...old[mKey], notes: e.target.value } }))}
        rows={2}
        placeholder="Financial reflections…"
        className="w-full rounded-lg border border-[#DFB8BA] px-3 py-2 text-sm"
      />
    </div>
  );
};

const BrainDumpPanel: React.FC<{ year: number }> = ({ year }) => {
  type Fields = Record<string, string>;
  const { value, update } = useCloudRecord<Record<string, Fields>>('brain-dump:v1', {}, year);
  const [date, setDate] = useState(toLocalDateKey());
  const d = value[date] || {};
  const setF = (k: string, v: string) => update((old) => ({ ...old, [date]: { ...old[date], [k]: v } }));
  return (
    <div className="dl-village-chapter sheet-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#3A1518]">Brain Dump</h2>
          <p className="text-xs text-[#8C6A6D]">A quiet space to capture everything on your mind.</p>
        </div>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-[#DFB8BA] px-3 py-1.5 text-xs" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          ['mind', 'What’s on my mind'],
          ['todos', 'Quick to-dos'],
          ['ideas', 'Ideas & sparks'],
          ['letgo', 'What I can let go of'],
        ].map(([k, label]) => (
          <div key={k}>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">{label}</label>
            <textarea
              rows={4}
              value={d[k] || ''}
              onChange={(e) => setF(k, e.target.value)}
              className="w-full rounded-lg border border-[#DFB8BA] bg-[#FDFBF9] p-3 text-sm"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

const BucketListPanel: React.FC<{ year: number }> = ({ year }) => {
  const { value, update, ready } = useCloudRecord<Record<string, boolean>>('bucket-list:v1', {}, year);
  const items = [
    'Watch a sunrise', 'Take a solo day trip', 'Visit a new city', 'See a live show',
    'Swim in the ocean', 'Have a picnic', 'Visit a museum', 'Go to a farmers market',
    'Watch the stars', 'Walk or run a 5k', 'Read 12 books', 'Try a new hobby',
    'Master one recipe', 'Pick up a new language', 'Try a pottery class', 'Learn to play one song',
  ];
  const {value:custom,update:updateCustom,ready:customReady}=useCloudRecord<{items:{id:string;label:string;archived?:boolean}[]}>('bucket-list-custom:v1',{items:[]},year);
  const entries=custom.items.length?custom.items:items.map(label=>({id:label.toLowerCase(),label,archived:false}));
  const [draft,setDraft]=useState('');
  const [editing,setEditing]=useState(false);
  return (
    <div className="dl-village-chapter sheet-card space-y-4 p-5 sm:p-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-[#3A1518]">Bucket List</h2>
        <p className="text-xs text-[#8C6A6D]">Keep track of experiences you want to have.</p>
      </div>
      <button type="button" disabled={!ready||!customReady} className="rounded-lg border px-3 py-2" onClick={()=>setEditing(!editing)}>{editing?'Finish editing':'Edit bucket list'}</button>
      {editing&&<form className="flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();if(!draft.trim())return;updateCustom(old=>({items:[...(old.items.length?old.items:entries),{id:crypto.randomUUID(),label:draft.trim()}]}));setDraft('');}}><input aria-label="New aspiration" value={draft} onChange={e=>setDraft(e.target.value)} className="min-w-0 flex-1 rounded-lg border p-2"/><button className="rounded-lg border px-3">Add</button></form>}
      <div className="grid gap-2 sm:grid-cols-2">
        {entries.filter(item=>!item.archived).map(item => {
          const k = item.id;
          const done = !!value[k];
          return editing ? <div key={k} className="flex gap-2"><input aria-label={'Rename '+item.label} defaultValue={item.label} onBlur={e=>{const label=e.target.value.trim();if(label)updateCustom(old=>({items:(old.items.length?old.items:entries).map(x=>x.id===k?{...x,label}:x)}));}} className="min-w-0 flex-1 rounded-lg border p-2"/><button type="button" className="rounded-lg border px-2" onClick={()=>updateCustom(old=>({items:(old.items.length?old.items:entries).map(x=>x.id===k?{...x,archived:true}:x)}))}>Remove</button></div> : (
            <button
              key={k}
              type="button"
              onClick={() => update((old) => ({ ...old, [k]: !old[k] }))}
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm ${done ? 'border-[#9E1B24] bg-[#F9ECEB] text-[#7A1219] line-through' : 'border-[#EED8D9] text-[#3A1518]'}`}
            >
              <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${done ? 'border-[#9E1B24] bg-[#9E1B24] text-white' : 'border-[#DFB8BA]'}`}>
                {done && <Check className="h-3 w-3" />}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const HomeRoutinePanel: React.FC<{ year: number }> = ({ year }) => {
  type Data = Record<string, Record<string, boolean>>;
  const { value, update } = useCloudRecord<Data>('home-routine:v1', {}, year);
  const [date, setDate] = useState(toLocalDateKey());
  const routines = ['Morning Routine', 'Work / Study', 'Meals', 'Home & Chores', 'Exercise / Movement', 'Personal Time', 'Night Routine'];
  const dayMap = value[date] || {};
  return (
    <div className="dl-village-chapter sheet-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#3A1518]">Home &amp; Routine</h2>
          <p className="text-xs text-[#8C6A6D]">Build a comfortable rhythm for your home.</p>
        </div>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-[#DFB8BA] px-3 py-1.5 text-xs" />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {routines.map((r) => {
          const done = !!dayMap[r];
          return (
            <button
              key={r}
              type="button"
              onClick={() => update((old) => ({ ...old, [date]: { ...(old[date] || {}), [r]: !old[date]?.[r] } }))}
              className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm ${done ? 'border-[#5B7334] bg-[#EEF3E7] text-[#3F5321]' : 'border-[#EED8D9] text-[#3A1518]'}`}
            >
              <span className={`flex h-5 w-5 items-center justify-center rounded border ${done ? 'border-[#5B7334] bg-[#5B7334] text-white' : 'border-[#DFB8BA]'}`}>
                {done && <Check className="h-3 w-3" />}
              </span>
              <span>{r}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const FitnessPanel: React.FC<{ year: number }> = ({ year }) => {
  const { value, update } = useCloudRecord<Record<string, boolean>>('fitness:exercised:v1', {}, year);
  const days = Array.from({ length: 28 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  return (
    <div className="dl-village-chapter sheet-card space-y-4 p-5 sm:p-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-[#3A1518]">Monthly Fitness</h2>
        <p className="text-xs text-[#8C6A6D]">Synced directly to original key <code>fitness:exercised:v1</code></p>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {days.map((dk) => {
          const done = !!value[dk];
          return (
            <button
              key={dk}
              type="button"
              onClick={() => update((old) => ({ ...old, [dk]: !old[dk] }))}
              className={`aspect-square rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                done ? 'border-[#9E1B24] bg-[#9E1B24] text-white' : 'border-[#EED8D9] bg-[#FDFBF9] text-[#8C6A6D]'
              }`}
              title={dk}
            >
              {Number(dk.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const NotesNotebookPanel: React.FC<{ year: number }> = ({ year }) => {
  type NotebookData = { text: string; items: { id: string; text: string; done?: boolean }[] };
  const [slug, setSlug] = useState<'notes' | 'academics' | 'entertainment'>('notes');
  const { value, update } = useCloudRecord<NotebookData>(`nb:${slug}`, { text: '', items: [] }, year);
  return (
    <div className="dl-village-chapter sheet-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#3A1518]">Chapter Notebooks</h2>
          <p className="text-xs text-[#8C6A6D]">Synced directly to original key <code>nb:{slug}</code></p>
        </div>
        <div className="flex gap-1 rounded-lg bg-[#F9ECEB] p-1">
          {([
            ['notes', 'Notes & Thoughts'],
            ['academics', 'Psychology'],
            ['entertainment', 'Entertainment'],
          ] as const).map(([s, label]) => (
            <button
              key={s}
              type="button"
              onClick={() => setSlug(s)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${slug === s ? 'bg-white text-[#3A1518] shadow-xs' : 'text-[#8C6A6D]'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <textarea
        rows={9}
        value={value.text || ''}
        onChange={(e) => update((old) => ({ ...old, text: e.target.value }))}
        placeholder="Write freely — saved offline and synced to your existing Supabase record…"
        className="w-full rounded-xl border border-[#DFB8BA] bg-[#FDFBF9] p-4 text-sm leading-relaxed text-[#3A1518]"
      />
    </div>
  );
};

export const OriginalChaptersView: React.FC<{ standalone?: ChapterKey }> = ({standalone}) => {
  const [selected, setActive] = useState<ChapterKey>('period');
  const active = standalone ?? selected;
  const [year, setYear] = useState(new Date().getFullYear());

  return (
    <div className="dl-personal-trackers space-y-5 anim-fade-up">
      <div className="dl-tracker-header flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#3A1518]">{standalone ? CHAPTER_TABS.find(t=>t.id===active)?.label : 'Original Chapters'}</h1>
          <p className="mt-0.5 text-sm text-[#8C6A6D]">
            Your personal records, organized by year.
          </p>
        </div>
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="rounded-lg border border-[#DFB8BA] bg-white px-3 py-2 text-xs font-medium text-[#3A1518]"
          aria-label="Tracker year"
        >
          {Array.from({length:Math.max(4,new Date().getFullYear()-2025+2)},(_,i)=>2025+i).map((y) => (
            <option key={y} value={y}>Year {y}</option>
          ))}
        </select>
      </div>

      {!standalone && <div className="flex flex-wrap gap-1 rounded-xl bg-[#F9ECEB] p-1.5">
        {CHAPTER_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActive(t.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              active === t.id ? 'bg-white text-[#9E1B24] shadow-xs' : 'text-[#6C4B4F] hover:text-[#3A1518]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>}

      {active === 'period' && <PeriodPanel year={year} />}
      {active === 'skincare' && <SkincarePanel year={year} />}
      {active === 'body' && <BodyPanel year={year} />}
      {active === 'eating' && <HealthyEatingPanel year={year} />}
      {active === 'income' && <IncomePanel year={year} />}
      {active === 'brain' && <BrainDumpPanel year={year} />}
      {active === 'bucket' && <BucketListPanel year={year} />}
      {active === 'home' && <HomeRoutinePanel year={year} />}
      {active === 'fitness' && <FitnessPanel year={year} />}
      {active === 'notes' && <NotesNotebookPanel year={year} />}
    </div>
  );
};
