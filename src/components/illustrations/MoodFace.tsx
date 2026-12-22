import React from 'react';
import { MoodLevel } from '../../types/planner';

export const MOOD_META: Record<MoodLevel, { label: string; color: string; bg: string }> = {
  1: { label: 'Tender', color: '#6E5B7B', bg: '#F2EFF5' },
  2: { label: 'Low', color: '#4A7C99', bg: '#EDF4F8' },
  3: { label: 'Steady', color: '#947B6A', bg: '#F6F1EE' },
  4: { label: 'Good', color: '#4E7A61', bg: '#EDF4EF' },
  5: { label: 'Radiant', color: '#A62435', bg: '#FBECED' },
};

interface MoodFaceProps {
  level: MoodLevel;
  size?: number;
  selected?: boolean;
}

export const MoodFace: React.FC<MoodFaceProps> = ({ level, size = 40, selected = false }) => {
  const meta = MOOD_META[level];
  const mouthPaths: Record<MoodLevel, string> = {
    1: 'M14 27 Q20 22 26 27',
    2: 'M15 26 Q20 23.5 25 26',
    3: 'M15 25 L25 25',
    4: 'M14 24 Q20 29.5 26 24',
    5: 'M13 23.5 Q20 31.5 27 23.5',
  };

  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      aria-hidden="true"
      className={`transition-transform duration-200 ${selected ? 'scale-110' : ''}`}
    >
      <circle
        cx="20"
        cy="20"
        r="17"
        fill={selected ? meta.color : meta.bg}
        stroke={meta.color}
        strokeWidth={selected ? 2 : 1.5}
      />
      {/* Gentle eyes */}
      {level === 5 ? (
        <>
          <path d="M12.5 16.5 Q14.5 13.5 16.5 16.5" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M23.5 16.5 Q25.5 13.5 27.5 16.5" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="14.5" cy="16.5" r="1.9" fill={selected ? '#FFFFFF' : meta.color} />
          <circle cx="25.5" cy="16.5" r="1.9" fill={selected ? '#FFFFFF' : meta.color} />
        </>
      )}
      {/* Cheeks for warm moods */}
      {level >= 4 && (
        <>
          <circle cx="11.5" cy="21.5" r="2.2" fill={selected ? '#F8E5E7' : meta.color} opacity={selected ? 0.35 : 0.16} />
          <circle cx="28.5" cy="21.5" r="2.2" fill={selected ? '#F8E5E7' : meta.color} opacity={selected ? 0.35 : 0.16} />
        </>
      )}
      <path
        d={mouthPaths[level]}
        fill="none"
        stroke={selected ? '#FFFFFF' : meta.color}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
};
