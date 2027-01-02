import React, { useCallback, useRef, useState } from 'react';
import { computeSleepDurationMinutes, formatDuration, formatMinutesToClock } from '../../utils/dates';

interface SleepDialProps {
  bedtimeMinutes: number;
  wakeMinutes: number;
  goalHours: number;
  onChange: (bedtimeMinutes: number, wakeMinutes: number) => void;
  size?: number;
  compact?: boolean;
}

const CX = 130;
const CY = 130;
const R = 94;

function minutesToAngleRad(minutes: number): number {
  // 00:00 (12 AM) at top (-90 deg), full 24h clockwise
  return (minutes / 1440) * Math.PI * 2 - Math.PI / 2;
}

function pointOnCircle(minutes: number, radius = R) {
  const rad = minutesToAngleRad(minutes);
  return {
    x: CX + Math.cos(rad) * radius,
    y: CY + Math.sin(rad) * radius,
  };
}

function describeArc(startMin: number, endMin: number): string {
  const duration = computeSleepDurationMinutes(startMin, endMin);
  const start = pointOnCircle(startMin);
  const end = pointOnCircle(endMin);
  const largeArc = duration > 720 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${R} ${R} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

export const SleepDial: React.FC<SleepDialProps> = ({
  bedtimeMinutes,
  wakeMinutes,
  goalHours,
  onChange,
  size = 248,
  compact = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState<'bed' | 'wake' | null>(null);

  const durationMins = computeSleepDurationMinutes(bedtimeMinutes, wakeMinutes);
  const goalDiff = durationMins - goalHours * 60;

  const clientPointToMinutes = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    const x = clientX - rect.left - rect.width / 2;
    const y = clientY - rect.top - rect.height / 2;
    let angle = Math.atan2(y, x) + Math.PI / 2;
    if (angle < 0) angle += Math.PI * 2;
    const rawMins = (angle / (Math.PI * 2)) * 1440;
    // Snap to 5-minute increments for effortless control
    return (Math.round(rawMins / 5) * 5) % 1440;
  }, []);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const mins = clientPointToMinutes(e.clientX, e.clientY);
    if (dragging === 'bed') {
      onChange(mins, wakeMinutes);
    } else {
      onChange(bedtimeMinutes, mins);
    }
  };

  const stopDrag = () => setDragging(null);

  const startHandle = (which: 'bed' | 'wake') => (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as Element).releasePointerCapture?.(e.pointerId);
    svgRef.current?.setPointerCapture?.(e.pointerId);
    setDragging(which);
  };

  const bedPt = pointOnCircle(bedtimeMinutes);
  const wakePt = pointOnCircle(wakeMinutes);

  return (
    <div className="flex flex-col items-center">
      <svg
        ref={svgRef}
        viewBox="0 0 260 260"
        width={size}
        height={size}
        className="dl-sleep-dial touch-none select-none max-w-full"
        onPointerMove={handlePointerMove}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        role="img"
        aria-label={`Circular sleep dial from ${formatMinutesToClock(bedtimeMinutes)} to ${formatMinutesToClock(wakeMinutes)}, duration ${formatDuration(durationMins)}`}
      >
        {/* Soft inner disc */}
        <circle cx={CX} cy={CY} r={R - 14} className="dl-sleep-disc" fill={compact ? '#F8F7FB' : '#F8F3F4'} stroke="#ECE6EC" strokeWidth="1" />

        {/* Subtle twinkling decorative stars inside inner dial */}
        <circle cx="96" cy="96" r="1.8" fill="#5D64A8" opacity="0.24" className="anim-twinkle" />
        <circle cx="162" cy="90" r="1.5" fill="#A62435" opacity="0.22" className="anim-twinkle" style={{ animationDelay: '1.1s' }} />
        <circle cx="152" cy="170" r="1.6" fill="#3F4B7A" opacity="0.25" className="anim-twinkle" style={{ animationDelay: '0.6s' }} />

        {/* Base track */}
        <circle cx={CX} cy={CY} r={R} fill="none" className="dl-sleep-track" stroke="#EFEAF2" strokeWidth={compact ? 18 : 22} />

        {/* Clock ticks (24h, major every 6h) */}
        {[0, 3, 6, 9, 12, 15, 18, 21].map((hr) => {
          const p1 = pointOnCircle(hr * 60, R - 20);
          const p2 = pointOnCircle(hr * 60, R - 15);
          return (
            <line
              key={hr}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#B5AEC0"
              strokeWidth={hr % 6 === 0 ? 2 : 1.2}
              strokeLinecap="round"
            />
          );
        })}

        {/* Cardinal labels */}
        <text x={CX} y={CY - 58} textAnchor="middle" fill="var(--dl-sleep-muted, #8C7B88)" fontSize={compact ? '12' : '10'} fontWeight="600">
          12 AM
        </text>
        <text x={CX + 58} y={CY + 4} textAnchor="middle" fill="var(--dl-sleep-muted, #8C7B88)" fontSize={compact ? '12' : '10'} fontWeight="600">
          6 AM
        </text>
        <text x={CX} y={CY + 66} textAnchor="middle" fill="var(--dl-sleep-muted, #8C7B88)" fontSize={compact ? '12' : '10'} fontWeight="600">
          12 PM
        </text>
        <text x={CX - 58} y={CY + 4} textAnchor="middle" fill="var(--dl-sleep-muted, #8C7B88)" fontSize={compact ? '12' : '10'} fontWeight="600">
          6 PM
        </text>

        {/* Sleep span arc */}
        <path
          d={describeArc(bedtimeMinutes, wakeMinutes)}
          fill="none"
          className="dl-sleep-arc" stroke={compact ? '#6E72B0' : '#A62435'}
          strokeWidth={compact ? 18 : 22}
          strokeLinecap="round"
          opacity="0.92"
        />

        {/* Center readout */}
        <text
          x={CX}
          y={CY - 6}
          textAnchor="middle"
          className="font-display font-semibold tabular-nums"
          style={{ fontSize: '26px', fill: 'var(--dl-sleep-label, #2B1B1E)' }}
        >
          {formatDuration(durationMins)}
        </text>
        <text
          x={CX}
          y={CY + 16}
          textAnchor="middle"
          style={{ fontSize: '11.5px', fill: goalDiff >= 0 ? 'var(--dl-sleep-success, #4E7A61)' : 'var(--dl-sleep-muted, #6C565A)' }}
        >
          {goalDiff >= 0 ? 'Goal reached' : `${formatDuration(Math.abs(goalDiff))} under goal`}
        </text>

        {/* Bedtime handle (moon) */}
        <g
          transform={`translate(${bedPt.x}, ${bedPt.y})`}
          onPointerDown={startHandle('bed')}
          className="cursor-grab active:cursor-grabbing"
          role="slider"
          aria-label={`Bedtime handle: ${formatMinutesToClock(bedtimeMinutes)}`}
          aria-valuemin={0}
          aria-valuemax={1435}
          aria-valuenow={bedtimeMinutes}
        >
          <circle cx="0" cy="0" r="15" fill="#FFFFFF" stroke="#8B1C2B" strokeWidth="2.5" />
          <path d="M 2 -6 A 6 6 0 1 0 6 4 A 5 5 0 1 1 2 -6 Z" fill="#A62435" />
        </g>

        {/* Wake-up handle (sun) */}
        <g
          transform={`translate(${wakePt.x}, ${wakePt.y})`}
          onPointerDown={startHandle('wake')}
          className="cursor-grab active:cursor-grabbing"
          role="slider"
          aria-label={`Wake-up handle: ${formatMinutesToClock(wakeMinutes)}`}
          aria-valuemin={0}
          aria-valuemax={1435}
          aria-valuenow={wakeMinutes}
        >
          <circle cx="0" cy="0" r="15" fill="#FFFFFF" stroke="#C27B48" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="5" fill="#C27B48" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <line
              key={deg}
              x1="0"
              y1="-8.5"
              x2="0"
              y2="-7"
              stroke="#C27B48"
              strokeWidth="1.5"
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      </svg>
    </div>
  );
};
