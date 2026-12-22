import React from 'react';

interface MovementRingProps {
  activeMinutes: number;
  activeGoal: number;
  steps: number;
  stepsGoal: number;
  weeklyWorkouts: number;
  weeklyGoal: number;
  size?: number;
  compact?: boolean;
}

/** Concentric illustrated movement rings in Dear, Life's warm terracotta, sage, and crimson palette. */
export const MovementRing: React.FC<MovementRingProps> = ({
  activeMinutes,
  activeGoal,
  steps,
  stepsGoal,
  weeklyWorkouts,
  weeklyGoal,
  size = 210,
  compact = false,
}) => {
  const cx = 100;
  const cy = 100;

  const rings = [
    {
      key: 'active',
      r: 82,
      stroke: '#D96B43',
      track: '#F6E6DF',
      pct: Math.min(1, activeMinutes / Math.max(1, activeGoal)),
      width: compact ? 11 : 13,
    },
    {
      key: 'steps',
      r: 64,
      stroke: '#4E7A61',
      track: '#E3EFE7',
      pct: Math.min(1, steps / Math.max(1, stepsGoal)),
      width: compact ? 11 : 13,
    },
    {
      key: 'weekly',
      r: 46,
      stroke: '#A62435',
      track: '#F4E2E5',
      pct: Math.min(1, weeklyWorkouts / Math.max(1, weeklyGoal)),
      width: compact ? 11 : 13,
    },
  ];

  const avgPct = Math.round(
    ((rings[0].pct + rings[1].pct + rings[2].pct) / 3) * 100,
  );

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className="shrink-0 overflow-visible"
      role="img"
      aria-label={`Movement progress: ${activeMinutes} of ${activeGoal} active minutes, ${steps.toLocaleString()} of ${stepsGoal.toLocaleString()} steps, ${weeklyWorkouts} of ${weeklyGoal} workouts this week`}
    >
      {/* Subtle botanical notch ticks around outer perimeter */}
      {!compact &&
        Array.from({ length: 12 }, (_, i) => {
          const angle = (i * 30 * Math.PI) / 180;
          const x1 = cx + Math.cos(angle) * 94;
          const y1 = cy + Math.sin(angle) * 94;
          const x2 = cx + Math.cos(angle) * 97;
          const y2 = cy + Math.sin(angle) * 97;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#DFD0D2"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          );
        })}

      <g transform="rotate(-90 100 100)">
        {rings.map((ring) => {
          const circ = 2 * Math.PI * ring.r;
          const filled = Math.max(ring.pct > 0 ? 4 : 0, ring.pct * circ);
          return (
            <g key={ring.key}>
              <circle
                cx={cx}
                cy={cy}
                r={ring.r}
                fill="none"
                stroke={ring.track}
                strokeWidth={ring.width}
              />
              <circle
                cx={cx}
                cy={cy}
                r={ring.r}
                fill="none"
                stroke={ring.stroke}
                strokeWidth={ring.width}
                strokeDasharray={`${filled} ${circ}`}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
            </g>
          );
        })}
      </g>

      <text
        x={cx}
        y={compact ? 98 : 96}
        textAnchor="middle"
        className="font-display font-semibold tabular-nums"
        fontSize={compact ? 22 : 24}
        fill="currentColor"
      >
        {avgPct}%
      </text>
      <text
        x={cx}
        y={compact ? 114 : 114}
        textAnchor="middle"
        fontSize={compact ? 10 : 10.5}
        fill="#8C767A"
      >
        daily rhythm
      </text>
    </svg>
  );
};
