import React, { useId } from 'react';
import { formatWater } from '../../utils/dates';

interface WaterGlassProps {
  currentMl: number;
  goalMl: number;
  unit: 'ml' | 'L';
  onQuickAdd: () => void;
  size?: 'sm' | 'lg' | 'card';
}

export const WaterGlass: React.FC<WaterGlassProps> = ({
  currentMl,
  goalMl,
  unit,
  onQuickAdd,
  size = 'sm',
}) => {
  const instanceId = useId().replace(/:/g, '');
  const ratio = Math.max(0, Math.min(1, goalMl > 0 ? currentMl / goalMl : 0));
  const pct = Math.round(ratio * 100);
  // Glass interior spans y = 26 to y = 178 (height = 152)
  const fillHeight = ratio * 162;
  const waterTopY = 184 - fillHeight;
  const widthClass = size === 'lg' ? 'h-56 w-44' : size === 'card' ? 'h-36 w-28' : 'h-40 w-32';

  return (
    <button
      type="button"
      onClick={onQuickAdd}
      className="dl-water-glass group relative flex flex-col items-center justify-center rounded-xl p-1 transition-transform active:scale-[0.98] focus-visible:outline-[#A62435]"
      aria-label={`Water intake ${formatWater(currentMl, unit)} of ${formatWater(goalMl, unit)} (${pct}%). Click to add a serving.`}
    >
      <svg viewBox="0 0 140 200" className={`${widthClass} overflow-visible`} aria-hidden="true">
        <defs>
          <clipPath id={`dlGlassClip_${instanceId}`}>
            <path d="M24 22 L116 22 L106 176 Q105 184 96 184 L44 184 Q35 184 34 176 Z" />
          </clipPath>
          <linearGradient id={`dlWaterGrad_${instanceId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9DE9FA" />
            <stop offset="100%" stopColor="#326DAE" />
          </linearGradient>
        </defs>

        {/* Glass interior background */}
        <path
          d="M24 22 L116 22 L106 176 Q105 184 96 184 L44 184 Q35 184 34 176 Z"
          fill="#F4F8FA" className="dl-glass-interior"
        />

        {/* Animated Water fill */}
        <g clipPath={`url(#dlGlassClip_${instanceId})`}>
          <g
            className="dl-water-level"
            style={{
              transform: `translateY(${waterTopY}px)`,
              transition: 'transform 650ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Wave ridge */}
            <path
              d="M0 4 Q 35 -6 70 4 T 140 4 T 210 4 T 280 4 L 280 190 L 0 190 Z"
              fill={`url(#dlWaterGrad_${instanceId})`}
              className="anim-water-wave"
            />
            <path
              d="M0 8 Q 35 0 70 8 T 140 8 T 210 8 T 280 8 L 280 190 L 0 190 Z"
              fill="#97CDE5"
              opacity="0.38"
              className="anim-water-wave"
              style={{ animationDuration: '7.5s' }}
            />
            {/* Gentle bubbles when filled */}
            {ratio > 0.15 && (
              <>
                <circle cx="52" cy="36" r="3" fill="#FFFFFF" opacity="0.45" className="anim-float" />
                <circle cx="84" cy="58" r="2.2" fill="#FFFFFF" opacity="0.38" className="anim-float" style={{ animationDelay: '1.1s' }} />
                <circle cx="68" cy="84" r="3.4" fill="#FFFFFF" opacity="0.3" className="anim-float" style={{ animationDelay: '2s' }} />
              </>
            )}
          </g>
        </g>

        {/* Subtle tick marks (25, 50, 75%) */}
        {[0.25, 0.5, 0.75].map((mark) => {
          const y = 184 - mark * 162;
          return (
            <line
              key={mark}
              x1="96"
              y1={y}
              x2="106"
              y2={y}
              stroke={ratio >= mark ? '#FFFFFF' : '#B7C8D2'}
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.85"
            />
          );
        })}

        {/* Glass shine */}
        <path
          d="M36 36 L42 168"
          stroke="#FFFFFF"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.55"
        />

        {/* Glass outline */}
        <path
          d="M24 22 L116 22 L106 176 Q105 184 96 184 L44 184 Q35 184 34 176 Z"
          fill="none"
          stroke="#91B8D0"
          strokeWidth="2.5"
          strokeLinejoin="round"
          className="transition-colors group-hover:stroke-[#83D5EE]"
        />
        {/* Top ellipse rim */}
        <ellipse
          cx="70"
          cy="22"
          rx="46"
          ry="6.5"
          fill="#FFFFFF"
          fillOpacity="0.55"
          stroke="#B59EA2"
          strokeWidth="2.2"
          className="transition-colors group-hover:stroke-[#A62435]"
        />

        {/* Centered crisp percentage */}
        <text
          x="70"
          y="108"
          textAnchor="middle"
          className="tabular-nums font-semibold"
          style={{
            fontSize: '20px',
            fill: ratio >= 0.48 ? '#FFFFFF' : 'var(--dl-glass-label, #2B1B1E)',
            transition: 'fill 300ms ease',
          }}
        >
          {pct}%
        </text>
      </svg>
    </button>
  );
};
