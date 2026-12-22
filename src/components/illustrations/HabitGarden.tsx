import React from 'react';
import { Habit } from '../../types/planner';

interface HabitGardenProps {
  habits: Habit[];
  todayLogs: Record<string, number>;
  onToggle: (habitId: string) => void;
  compact?: boolean;
}

export const HabitGarden: React.FC<HabitGardenProps> = ({ habits, todayLogs, onToggle, compact = false }) => {
  const active = habits.filter((h) => !h.archived);

  if (active.length === 0) {
    return (
      <div className="flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-[#DFCFD1] bg-[#FBF8F7] px-4 text-center">
        <p className="text-sm text-[#6C565A]">Your garden is waiting for its first seed.</p>
        <p className="mt-1 text-xs text-[#968184]">Add a habit to watch flowers bloom here.</p>
      </div>
    );
  }

  const displayList = compact ? active.slice(0, 6) : active;

  return (
    <div className="relative overflow-hidden rounded-xl border border-[#E8DDDE] bg-[#F4F0E9]">
      {/* Sky backdrop inside garden bed */}
      <div
        className="px-3 pt-4 pb-1"
        style={{
          background: 'linear-gradient(180deg, #FBF8F7 0%, #F2F5F0 70%, #E3ECE0 100%)',
        }}
      >
        <div
          className={`grid items-end gap-2 ${
            compact ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6'
          }`}
        >
          {displayList.map((habit, idx) => {
            const count = todayLogs[habit.id] ?? 0;
            const ratio = Math.min(1, count / Math.max(1, habit.targetCount));
            const bloomed = ratio >= 1;
            const stemHeight = bloomed ? 56 : ratio > 0 ? 40 : 24;
            const leafOffset = idx % 2 === 0 ? 1 : -1;

            return (
              <button
                key={habit.id}
                type="button"
                onClick={() => onToggle(habit.id)}
                className="group flex flex-col items-center rounded-lg px-1 pt-2 pb-1 text-center transition-colors hover:bg-white/60 focus-visible:bg-white/80 min-h-[44px]"
                aria-pressed={bloomed}
                aria-label={`${habit.name}: ${bloomed ? 'Completed — click to undo' : 'Click to complete and bloom'}`}
              >
                <svg
                  viewBox="0 0 72 90"
                  className="h-[82px] w-[66px] overflow-visible"
                  aria-hidden="true"
                >
                  {/* Stem */}
                  <path
                    d={`M36 86 Q ${36 + leafOffset * 6} ${86 - stemHeight / 2} 36 ${86 - stemHeight}`}
                    fill="none"
                    stroke={bloomed ? '#3F6A4F' : '#73947A'}
                    strokeWidth={bloomed ? 3.2 : 2.6}
                    strokeLinecap="round"
                    className="transition-all duration-300"
                  />
                  {/* Leaves */}
                  <path
                    d={`M36 70 Q ${36 - 14} 64 ${36 - 18} 56 Q ${36 - 6} 58 36 68 Z`}
                    fill={bloomed ? '#4E7A61' : '#8BA990'}
                  />
                  {ratio > 0 && (
                    <path
                      d={`M36 64 Q ${36 + 14} 58 ${36 + 18} 50 Q ${36 + 6} 52 36 62 Z`}
                      fill={bloomed ? '#5F8F70' : '#96B59C'}
                    />
                  )}
                  {/* Blossom or Bud */}
                  {bloomed ? (
                    <g transform={`translate(36, ${86 - stemHeight})`} className="anim-bloom">
                      {[0, 60, 120, 180, 240, 300].map((angle) => (
                        <ellipse
                          key={angle}
                          cx="0"
                          cy="-10"
                          rx="6.2"
                          ry="10"
                          fill={habit.color}
                          transform={`rotate(${angle})`}
                          opacity="0.92"
                        />
                      ))}
                      <circle cx="0" cy="0" r="6" fill="#F9DC8F" />
                      <circle cx="0" cy="0" r="3" fill="#E3B353" />
                    </g>
                  ) : ratio > 0 ? (
                    <g transform={`translate(36, ${86 - stemHeight})`}>
                      <ellipse cx="0" cy="-4" rx="6.5" ry="9" fill={habit.color} opacity="0.72" />
                      <ellipse cx="0" cy="0" rx="5" ry="4" fill="#4E7A61" />
                    </g>
                  ) : (
                    <g transform={`translate(36, ${86 - stemHeight})`}>
                      <ellipse cx="0" cy="-3" rx="4.5" ry="6" fill="#88A68C" />
                      <circle cx="0" cy="-5" r="2" fill={habit.color} opacity="0.55" />
                    </g>
                  )}
                </svg>
                <span className="mt-0.5 line-clamp-1 max-w-full text-[11px] font-medium text-[#2B1B1E] group-hover:text-[#A62435]">
                  {habit.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Soil bed */}
      <div className="h-4 w-full bg-[#7A594B] border-t-2 border-[#634538]" />
    </div>
  );
};
