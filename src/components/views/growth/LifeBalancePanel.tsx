import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { usePlanner } from '../../../store/PlannerContext';
import { formatShortDate } from '../../../utils/dates';

export const LifeBalancePanel: React.FC = () => {
  const { state, updateLifeCategory, addLifeCategory, deleteLifeCategory, saveLifeSnapshot } = usePlanner();
  const [newName, setNewName] = useState('');
  const [newGoal, setNewGoal] = useState('');

  const categories = state.lifeCategories;
  const prevSnapshot = state.lifeSnapshots[0];

  // Auto-calculated activity counts separated clearly from self-reported satisfaction
  const activityCounts = useMemo(() => {
    const map: Record<string, number> = {};
    categories.forEach((cat) => {
      const tagSet = new Set([cat.name.toLowerCase(), ...cat.linkedTags.map((t) => t.toLowerCase())]);
      const habitHits = state.habits.filter((h) => !h.archived && tagSet.has(h.category.toLowerCase())).length;
      const taskHits = state.tasks.filter((t) => !t.archived && tagSet.has(t.category.toLowerCase())).length;
      const focusHits = state.focusSessions.filter((f) => tagSet.has(f.category.toLowerCase())).length;
      map[cat.id] = habitHits + taskHits + focusHits;
    });
    return map;
  }, [categories, state.habits, state.tasks, state.focusSessions]);

  // SVG Radar Wheel coordinates
  const cx = 150;
  const cy = 150;
  const maxR = 104;
  const polygonPoints = (scores: number[]) =>
    scores
      .map((val, idx) => {
        const angle = (idx / Math.max(1, scores.length)) * Math.PI * 2 - Math.PI / 2;
        const r = (Math.max(1, Math.min(10, val)) / 10) * maxR;
        return `${cx + Math.cos(angle) * r},${cy + Math.sin(angle) * r}`;
      })
      .join(' ');

  const currentPts = polygonPoints(categories.map((c) => c.satisfaction));
  const previousPts = prevSnapshot
    ? polygonPoints(categories.map((c) => prevSnapshot.scores[c.id] ?? 5))
    : null;

  const avgSatisfaction =
    categories.length > 0
      ? (categories.reduce((s, c) => s + c.satisfaction, 0) / categories.length).toFixed(1)
      : '0.0';

  return (
    <div className="dl-life-balance space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#2B1B1E]">Life Balance Wheel</h2>
          <p className="text-xs text-[#6C565A]">
            Self-reported satisfaction is shown separately from recorded activity counts.
          </p>
        </div>
        <button
          type="button"
          onClick={saveLifeSnapshot}
          className="rounded-lg bg-[#A62435] px-4 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
        >
          Save check-in snapshot
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Radar SVG */}
        <div className="sheet-card flex flex-col items-center p-5 lg:col-span-5">
          <svg viewBox="0 0 300 300" className="dl-balance-wheel h-auto w-full max-w-[300px]" role="img" aria-label="Life balance wheel chart">
            {[0.25, 0.5, 0.75, 1].map((ring) => (
              <circle
                key={ring}
                cx={cx}
                cy={cy}
                r={maxR * ring}
                fill="none"
                stroke="var(--dl-balance-grid,#EFE6E7)"
                strokeWidth="1"
              />
            ))}
            {categories.map((cat, idx) => {
              const angle = (idx / Math.max(1, categories.length)) * Math.PI * 2 - Math.PI / 2;
              const x = cx + Math.cos(angle) * maxR;
              const y = cy + Math.sin(angle) * maxR;
              const lx = cx + Math.cos(angle) * (maxR + 22);
              const ly = cy + Math.sin(angle) * (maxR + 22);
              return (
                <g key={cat.id}>
                  <line x1={cx} y1={cy} x2={x} y2={y} stroke="var(--dl-balance-grid,#EDE2E4)" strokeWidth="1" />
                  <text
                    x={lx}
                    y={ly + 3}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--dl-balance-label,#5A4548)"
                    fontWeight="500"
                  >
                    {cat.name.length > 11 ? cat.name.slice(0, 10) + '…' : cat.name}
                  </text>
                </g>
              );
            })}
            {previousPts && (
              <polygon
                points={previousPts}
                fill="#8C767A"
                fillOpacity="0.12"
                stroke="#8C767A"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
            )}
            <polygon
              points={currentPts}
              fill="var(--dl-balance-accent,#A62435)"
              fillOpacity="0.18"
              stroke="var(--dl-balance-accent,#A62435)"
              strokeWidth="2.2"
            />
          </svg>
          <p className="mt-1 font-display text-xl font-semibold text-[#2B1B1E] tabular-nums">
            {avgSatisfaction} / 10 average
          </p>
          {prevSnapshot && (
            <p className="mt-0.5 text-[11px] text-[#6C565A]">
              Dashed line: snapshot from {formatShortDate(prevSnapshot.date)}
            </p>
          )}
        </div>

        {/* Category sliders */}
        <div className="space-y-3 lg:col-span-7">
          {categories.map((cat) => (
            <div key={cat.id} className="sheet-card p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: cat.color }} />
                  <h3 className="text-sm font-semibold text-[#2B1B1E]">{cat.name}</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6C565A]">
                  <span className="tabular-nums">{activityCounts[cat.id] ?? 0} tracked items</span>
                  <span className="font-semibold text-[#A62435] tabular-nums">
                    Self-rated {cat.satisfaction}/10
                  </span>
                  {categories.length > 3 && (
                    <button
                      type="button"
                      onClick={() => deleteLifeCategory(cat.id)}
                      className="text-[#968184] hover:text-[#A62435]"
                      aria-label={`Remove ${cat.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={cat.satisfaction}
                onChange={(e) => updateLifeCategory({ ...cat, satisfaction: Number(e.target.value) })}
                className="dl-slider mt-3 w-full"
                aria-label={`${cat.name} satisfaction rating`}
              />
              <input
                type="text"
                value={cat.reflection}
                onChange={(e) => updateLifeCategory({ ...cat, reflection: e.target.value })}
                placeholder="Brief reflection for this area..."
                className="mt-2.5 w-full border-b border-[#EFE6E7] bg-transparent py-1 text-xs text-[#4F3B3E] placeholder:text-[#A99598] focus:border-[#A62435] focus:outline-none"
              />
            </div>
          ))}

          {/* Add custom category */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newName.trim()) return;
              addLifeCategory(newName.trim(), '#A62435', newGoal.trim());
              setNewName('');
              setNewGoal('');
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New category name..."
              className="flex-1 min-w-[140px] rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              placeholder="Optional goal..."
              className="flex-1 min-w-[160px] rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E3D5D7] bg-white px-3.5 py-2 text-xs font-medium text-[#2B1B1E] hover:bg-[#F5EFEE]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add area
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
