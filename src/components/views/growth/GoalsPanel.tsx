import React, { useState } from 'react';
import { Archive, Check, Edit2, Plus, Trash2 } from 'lucide-react';
import { usePlanner } from '../../../store/PlannerContext';
import { Goal, GoalHorizon } from '../../../types/planner';
import { computeGoalProgress } from '../../../utils/achievements';
import { addDays, formatShortDate, toLocalDateKey, uid } from '../../../utils/dates';
import { Modal } from '../../shared/Modal';

export const GoalsPanel: React.FC = () => {
  const { state, saveGoal, toggleGoalMilestone, deleteGoal, archiveGoal } = usePlanner();
  const [editing, setEditing] = useState<Partial<Goal> | null>(null);
  const [newMilestone, setNewMilestone] = useState('');

  const activeGoals = state.goals.filter((g) => !g.archived);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.title?.trim()) return;
    saveGoal({
      id: editing.id,
      title: editing.title.trim(),
      category: editing.category || 'Personal growth',
      horizon: editing.horizon || 'short-term',
      targetDate: editing.targetDate || addDays(toLocalDateKey(), 30),
      notes: editing.notes || '',
      progressMode: editing.progressMode || 'milestones',
      manualProgress: Number(editing.manualProgress) || 0,
      linkedHabitIds: editing.linkedHabitIds || [],
      linkedTaskIds: editing.linkedTaskIds || [],
      milestones: editing.milestones || [],
      readingMetric: editing.readingMetric,
      readingTarget: editing.readingTarget ? Math.max(1, Number(editing.readingTarget)) : undefined,
      includeAudiobooks: editing.includeAudiobooks,
      completed: !!editing.completed,
      archived: editing.archived,
    });
    setEditing(null);
  };

  const RING_COLORS = ['#6E72B0', '#4E7A61', '#D96B43', '#4A89AA', '#A62435'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#8C767A]">Goals</p>
          <h2 className="font-display text-3xl font-semibold text-[#2B1B1E]">Where you&apos;re headed</h2>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: '',
              category: 'Well-being',
              horizon: 'short-term',
              targetDate: addDays(toLocalDateKey(), 30),
              notes: '',
              progressMode: 'milestones',
              manualProgress: 0,
              linkedHabitIds: [],
              linkedTaskIds: [],
              milestones: [],
              completed: false,
            })
          }
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#A62435] px-4 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
        >
          <Plus className="h-3.5 w-3.5" />
          New goal
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {activeGoals.length === 0 ? (
          <div className="sheet-card col-span-full p-8 text-center text-sm text-[#6C565A]">
            No active goals yet. Set a gentle target to work toward.
          </div>
        ) : (
          activeGoals.map((goal, idx) => {
            const pct = computeGoalProgress(state, goal);
            const r = 21;
            const circ = 2 * Math.PI * r;
            const ringColor = pct >= 100 ? '#4E7A61' : RING_COLORS[idx % RING_COLORS.length];
            return (
              <div
                key={goal.id}
                className="dl-growth-goal sheet-card anim-card-rise flex flex-col justify-between gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5"
                style={{ animationDelay: `${idx * 70}ms` }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#8C767A]">
                        {goal.category} · Due {formatShortDate(goal.targetDate)}
                      </p>
                      <h3 className="font-display mt-1 text-lg font-semibold leading-snug text-[#2B1B1E]">
                        {goal.title}
                      </h3>
                    </div>

                    {/* Thin colorful circular progress ring top-right */}
                    <svg viewBox="0 0 52 52" className="h-13 w-13 shrink-0">
                      <circle cx="26" cy="26" r={r} fill="none" stroke="#F0E8E7" strokeWidth="3.5" />
                      <circle
                        cx="26"
                        cy="26"
                        r={r}
                        fill="none"
                        stroke={ringColor}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        strokeDashoffset={circ * (1 - pct / 100)}
                        transform="rotate(-90 26 26)"
                        style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                      />
                      <text x="26" y="30" textAnchor="middle" className="tabular-nums text-[11px] font-semibold" fill="var(--text-primary, #2B1B1E)">
                        {pct}%
                      </text>
                    </svg>
                  </div>

                  {goal.notes && <p className="text-xs leading-relaxed text-[#6C565A]">{goal.notes}</p>}

                  {goal.milestones.length > 0 && (
                    <ul className="space-y-2 border-t border-[#F3ECEB] pt-3">
                      {goal.milestones.map((m) => (
                        <li key={m.id}>
                          <button
                            type="button"
                            onClick={() => toggleGoalMilestone(goal.id, m.id)}
                            className="flex w-full items-center gap-2.5 text-left text-xs text-[#2B1B1E] hover:text-[#A62435]"
                          >
                            <span
                              key={m.completed ? 'done' : 'todo'}
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${m.completed ? 'anim-pop-check' : ''}`}
                              style={{
                                borderColor: m.completed ? ringColor : '#CFC0C2',
                                backgroundColor: m.completed ? ringColor : '#FFFFFF',
                                color: '#FFFFFF',
                              }}
                            >
                              {m.completed && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </span>
                            <span className={m.completed ? 'line-through text-[#968184]' : ''}>{m.title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-[#F3ECEB] pt-2.5">
                  <span className="text-[10px] capitalize text-[#8C767A]">
                    {goal.horizon.replace('-', ' ')} · {goal.progressMode}
                  </span>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => setEditing(goal)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE]"
                      aria-label={`Edit ${goal.title}`}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => archiveGoal(goal.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#F5EFEE]"
                      aria-label={`Archive ${goal.title}`}
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGoal(goal.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C565A] hover:bg-[#FDF4F5] hover:text-[#A62435]"
                      aria-label={`Delete ${goal.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? 'Edit goal' : 'New goal'}>
        <form onSubmit={handleSave} className="space-y-4">
          <input
            type="text"
            value={editing?.title ?? ''}
            onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
            placeholder="Goal title"
            className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2.5 text-sm"
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Category</label>
              <input
                type="text"
                value={editing?.category ?? ''}
                onChange={(e) => setEditing((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Horizon</label>
              <select
                value={editing?.horizon ?? 'short-term'}
                onChange={(e) => setEditing((p) => ({ ...p, horizon: e.target.value as GoalHorizon }))}
                className="w-full rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-sm"
              >
                <option value="short-term">Short-term</option>
                <option value="long-term">Long-term</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Target date</label>
              <input
                type="date"
                value={editing?.targetDate ?? toLocalDateKey()}
                onChange={(e) => setEditing((p) => ({ ...p, targetDate: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Progress source</label>
              <select
                value={editing?.progressMode ?? 'milestones'}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, progressMode: e.target.value as Goal['progressMode'] }))
                }
                className="w-full rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-sm"
              >
                <option value="milestones">Milestones</option>
                <option value="manual">Manual percentage</option>
                <option value="habits">Linked habits (7d)</option>
                <option value="tasks">Linked tasks</option>
                <option value="reading">Reading (Booklynn)</option>
              </select>
            </div>
          </div>

          {editing?.progressMode === 'reading' && (
            <div className="space-y-3 rounded-xl border border-[#EFE5E4] bg-[#FBF8F7] p-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] text-[#6C565A]">Reading metric</label>
                  <select
                    value={editing.readingMetric ?? 'daily_minutes'}
                    onChange={(e) =>
                      setEditing((p) => ({
                        ...p,
                        readingMetric: e.target.value as Goal['readingMetric'],
                      }))
                    }
                    className="w-full rounded-lg border border-[#E3D5D7] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="daily_minutes">Daily reading minutes</option>
                    <option value="daily_pages">Daily pages read</option>
                    <option value="weekly_minutes">Weekly reading minutes</option>
                    <option value="audiobook_minutes">Daily audiobook minutes</option>
                    <option value="monthly_books">Monthly books finished</option>
                    <option value="annual_books">Annual books finished</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#6C565A]">Target</label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={editing.readingTarget ?? 30}
                    onChange={(e) =>
                      setEditing((p) => ({
                        ...p,
                        readingTarget: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-full rounded-lg border border-[#E3D5D7] bg-white px-2.5 py-1.5 text-xs tabular-nums"
                  />
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-[#2B1B1E]">
                <input
                  type="checkbox"
                  checked={editing.includeAudiobooks === true}
                  onChange={(e) =>
                    setEditing((p) => ({ ...p, includeAudiobooks: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#A62435]"
                />
                Include audiobook sessions in this goal
              </label>
            </div>
          )}

          {editing?.progressMode === 'manual' && (
            <div>
              <label className="mb-1 block text-xs text-[#6C565A] tabular-nums">
                Progress: {editing.manualProgress ?? 0}%
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={editing.manualProgress ?? 0}
                onChange={(e) => setEditing((p) => ({ ...p, manualProgress: Number(e.target.value) }))}
                className="dl-slider w-full"
              />
            </div>
          )}

          {editing?.progressMode === 'habits' && (
            <div className="space-y-1">
              <span className="block text-xs text-[#6C565A]">Link active habits</span>
              <div className="flex flex-wrap gap-1.5">
                {state.habits.filter((h) => !h.archived).map((h) => {
                  const sel = (editing.linkedHabitIds ?? []).includes(h.id);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        const cur = editing.linkedHabitIds ?? [];
                        setEditing((p) => ({
                          ...p,
                          linkedHabitIds: sel ? cur.filter((id) => id !== h.id) : [...cur, h.id],
                        }));
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-xs ${
                        sel ? 'border-[#A62435] bg-[#A62435] text-white' : 'border-[#E3D5D7] text-[#6C565A]'
                      }`}
                    >
                      {h.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {editing?.progressMode === 'tasks' && (
            <div className="space-y-1">
              <span className="block text-xs text-[#6C565A]">Link tasks</span>
              <div className="flex flex-wrap gap-1.5">
                {state.tasks.filter((t) => !t.archived).slice(0, 12).map((t) => {
                  const sel = (editing.linkedTaskIds ?? []).includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        const cur = editing.linkedTaskIds ?? [];
                        setEditing((p) => ({
                          ...p,
                          linkedTaskIds: sel ? cur.filter((id) => id !== t.id) : [...cur, t.id],
                        }));
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-xs ${
                        sel ? 'border-[#A62435] bg-[#A62435] text-white' : 'border-[#E3D5D7] text-[#6C565A]'
                      }`}
                    >
                      {t.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs text-[#6C565A]">Milestones</label>
            <div className="space-y-1.5">
              {(editing?.milestones ?? []).map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg bg-[#FBF8F7] px-3 py-1.5 text-xs">
                  <span>{m.title}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing((p) => ({
                        ...p,
                        milestones: (p?.milestones ?? []).filter((x) => x.id !== m.id),
                      }))
                    }
                    className="text-[#A62435]"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMilestone}
                  onChange={(e) => setNewMilestone(e.target.value)}
                  placeholder="Add milestone..."
                  className="flex-1 rounded-lg border border-[#E3D5D7] px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newMilestone.trim()) return;
                    setEditing((p) => ({
                      ...p,
                      milestones: [...(p?.milestones ?? []), { id: uid('ms'), title: newMilestone.trim(), completed: false }],
                    }));
                    setNewMilestone('');
                  }}
                  className="rounded-lg border border-[#E3D5D7] px-3 py-1.5 text-xs font-medium text-[#2B1B1E]"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <textarea
            value={editing?.notes ?? ''}
            onChange={(e) => setEditing((p) => ({ ...p, notes: e.target.value }))}
            rows={2}
            placeholder="Why does this goal matter?"
            className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
          />

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-[#E3D5D7] px-4 py-2 text-sm text-[#6C565A]">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#A62435] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B]">
              Save goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
