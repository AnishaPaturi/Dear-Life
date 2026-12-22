import React, { useEffect, useMemo, useState } from 'react';
import { Habit, NavView, TimeOfDay } from '../../types/planner';

interface LivingLandscapeProps {
  period: TimeOfDay;
  userName?: string;
  habits?: Habit[];
  todayLogs?: Record<string, number>;
  habitsDone: number;
  habitsTotal: number;
  waterPct: number;
  focusMinutesToday: number;
  dateLabel: string;
  onNavigate: (view: NavView) => void;
  onToggleHabit?: (habitId: string) => void;
}

const FLOWER_PALETTE = [
  { kind: 'tulip', color: '#E86C3A', alt: '#F4A173' },
  { kind: 'daisy', color: '#F5C443', alt: '#FFF7DF' },
  { kind: 'cosmos', color: '#E46E9A', alt: '#F7C2D5' },
  { kind: 'poppy', color: '#D64045', alt: '#F29C9E' },
  { kind: 'aster', color: '#8A6BC1', alt: '#C8B4EB' },
  { kind: 'bell', color: '#5698C3', alt: '#A8D2EE' },
  { kind: 'tulip', color: '#E88A52', alt: '#FAD2B6' },
  { kind: 'daisy', color: '#FFFFFF', alt: '#F3C74D' },
  { kind: 'cosmos', color: '#D4577A', alt: '#F4B6C7' },
  { kind: 'lavender', color: '#9D79CF', alt: '#D5C3F0' },
  { kind: 'poppy', color: '#C8323B', alt: '#F0A4A8' },
  { kind: 'tulip', color: '#F0B642', alt: '#FCE09B' },
  { kind: 'aster', color: '#7D9EC0', alt: '#C1D6EA' },
  { kind: 'cosmos', color: '#E97C72', alt: '#FAC2BC' },
] as const;

const STARS = [
  { x: 58, y: 26, r: 1.4, d: '0s' },
  { x: 118, y: 58, r: 1.1, d: '0.6s' },
  { x: 192, y: 34, r: 1.6, d: '1.2s' },
  { x: 268, y: 22, r: 1.1, d: '1.8s' },
  { x: 334, y: 66, r: 1.3, d: '0.3s' },
  { x: 408, y: 30, r: 1.8, d: '2.1s' },
  { x: 486, y: 52, r: 1.1, d: '0.9s' },
  { x: 562, y: 24, r: 1.5, d: '1.5s' },
  { x: 636, y: 60, r: 1.2, d: '2.4s' },
  { x: 702, y: 28, r: 1.7, d: '0.4s' },
  { x: 778, y: 74, r: 1.2, d: '1.1s' },
  { x: 846, y: 36, r: 1.6, d: '1.9s' },
  { x: 912, y: 54, r: 1.3, d: '0.7s' },
  { x: 980, y: 28, r: 1.5, d: '2.2s' },
];

const FIREFLIES = [
  { x: 150, y: 156, d: '0s' },
  { x: 310, y: 138, d: '1.3s' },
  { x: 465, y: 162, d: '0.5s' },
  { x: 615, y: 134, d: '2.1s' },
  { x: 760, y: 154, d: '0.9s' },
  { x: 895, y: 142, d: '1.7s' },
];

function getHeroGreeting(period: TimeOfDay, userName?: string): string {
  const name = userName?.trim();
  const base =
    period === 'morning'
      ? 'Good morning'
      : period === 'day'
        ? 'Good afternoon'
        : period === 'evening'
          ? 'Good evening'
          : 'Still up';
  return name ? `${base}, ${name}` : base;
}

export const LivingLandscape: React.FC<LivingLandscapeProps> = ({
  period,
  userName,
  habits = [],
  todayLogs = {},
  habitsDone,
  habitsTotal,
  dateLabel,
  onNavigate,
  onToggleHabit,
}) => {
  const isNightLike = period === 'night' || period === 'evening';
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [hoveredSlot, setHoveredSlot] = useState<{ name: string; bloomed: boolean } | null>(null);
  const [clockLabel, setClockLabel] = useState(() =>
    new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setClockLabel(new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setParallax({ x: nx, y: ny });
  };

  const skyConfig = useMemo(() => {
    switch (period) {
      case 'morning':
        return {
          skyTop: '#6DA4DB',
          skyMid: '#A6D0EC',
          skyBottom: '#E9F2EC',
          hillBack: '#97BF9B',
          hillMid: '#79AA7E',
          hillFront: '#5D8E62',
          ground: '#4C7A52',
          textMain: '#1E2A36',
          textSub: '#3E5162',
          showSun: true,
          showMoon: false,
          showStars: false,
          sunColor: '#FFE599',
          sunX: 830,
          sunY: 62,
          cloudOpacity: 0.9,
          cloudFill: '#FFFFFF',
        };
      case 'day':
        return {
          skyTop: '#5D9BD5',
          skyMid: '#9FCBEC',
          skyBottom: '#E2F1F5',
          hillBack: '#8FBA94',
          hillMid: '#6FA376',
          hillFront: '#53895B',
          ground: '#437349',
          textMain: '#172532',
          textSub: '#344B5E',
          showSun: true,
          showMoon: false,
          showStars: false,
          sunColor: '#FFE9A8',
          sunX: 855,
          sunY: 56,
          cloudOpacity: 0.94,
          cloudFill: '#FFFFFF',
        };
      case 'evening':
        return {
          skyTop: '#242E5C',
          skyMid: '#6B4C7B',
          skyBottom: '#DF9B8A',
          hillBack: '#464160',
          hillMid: '#373C4F',
          hillFront: '#2B3A3D',
          ground: '#1F2F2E',
          textMain: '#FFF7F2',
          textSub: '#E7D5DA',
          showSun: true,
          showMoon: false,
          showStars: true,
          sunColor: '#FFD1A0',
          sunX: 835,
          sunY: 112,
          cloudOpacity: 0.52,
          cloudFill: '#E6B7B5',
        };
      case 'night':
      default:
        return {
          skyTop: '#0E1733',
          skyMid: '#192958',
          skyBottom: '#354883',
          hillBack: '#1D2949',
          hillMid: '#1C2E3F',
          hillFront: '#1A3434',
          ground: '#132826',
          textMain: '#F8FAFF',
          textSub: '#C6D2F0',
          showSun: false,
          showMoon: true,
          showStars: true,
          sunColor: '#F6EBC8',
          sunX: 845,
          sunY: 56,
          cloudOpacity: 0.22,
          cloudFill: '#4C5F93',
        };
    }
  }, [period]);

  const meadowSlots = useMemo(() => {
    const count = 14;
    const activeHabits = habits.filter((h) => !h.archived);
    return Array.from({ length: count }, (_, i) => {
      const habit = activeHabits[i];
      const preset = FLOWER_PALETTE[i % FLOWER_PALETTE.length];
      const x = 44 + (i / (count - 1)) * 932;
      const baseHeight = 52 + ((i * 19) % 24);
      const bloomed = habit
        ? (todayLogs[habit.id] ?? 0) >= habit.targetCount
        : i < Math.round((habitsDone / Math.max(1, habitsTotal)) * count);
      return {
        id: habit?.id ?? `slot_${i}`,
        habit,
        name: habit?.name ?? `Bloom ${i + 1}`,
        x,
        stemH: bloomed ? baseHeight : Math.round(baseHeight * 0.56),
        color: habit?.color || preset.color,
        alt: preset.alt,
        kind: preset.kind,
        bloomed,
        swayDelay: `${(i * 0.35).toFixed(2)}s`,
      };
    });
  }, [habits, todayLogs, habitsDone, habitsTotal]);

  const renderBlossom = (slot: (typeof meadowSlots)[number]) => {
    if (!slot.bloomed) {
      return (
        <g>
          <ellipse cx="0" cy="-2" rx="4.5" ry="7" fill={isNightLike ? '#4E725E' : '#7AA17D'} />
          <circle cx="0" cy="-6" r="2.2" fill={slot.color} opacity="0.65" />
        </g>
      );
    }

    switch (slot.kind) {
      case 'tulip':
        return (
          <g className="anim-bloom">
            <path d="M-9 -2 C-10 -15 -3 -19 0 -13 C3 -19 10 -15 9 -2 C7 5 -7 5 -9 -2 Z" fill={slot.color} />
            <path d="M-4 -2 C-4 -10 -1 -14 0 -11 C1 -14 4 -10 4 -2 Z" fill={slot.alt} opacity="0.7" />
          </g>
        );
      case 'poppy':
        return (
          <g className="anim-bloom">
            <circle cx="-6" cy="-5" r="7.5" fill={slot.color} opacity="0.94" />
            <circle cx="6" cy="-5" r="7.5" fill={slot.color} opacity="0.94" />
            <circle cx="0" cy="-10" r="7.5" fill={slot.color} />
            <circle cx="0" cy="0" r="6.5" fill={slot.alt} opacity="0.3" />
            <circle cx="0" cy="-5" r="3.4" fill="#2A1619" />
          </g>
        );
      case 'lavender':
        return (
          <g className="anim-bloom">
            {[0, -7, -14, -21].map((dy, idx) => (
              <g key={dy} transform={`translate(0, ${dy})`}>
                <ellipse cx="-3.5" cy="0" rx="3.4" ry="2.6" fill={slot.color} opacity={1 - idx * 0.12} />
                <ellipse cx="3.5" cy="0" rx="3.4" ry="2.6" fill={slot.alt} opacity={0.9 - idx * 0.12} />
              </g>
            ))}
          </g>
        );
      case 'bell':
        return (
          <g className="anim-bloom">
            <path d="M-10 -3 Q-6 -16 0 -16 Q6 -16 10 -3 L7 2 L2 -1 L-2 -1 L-7 2 Z" fill={slot.color} />
            <circle cx="0" cy="-1" r="2.2" fill="#FFF3C4" />
          </g>
        );
      case 'aster':
      case 'cosmos':
      case 'daisy':
      default:
        return (
          <g className="anim-bloom">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((ang) => (
              <ellipse
                key={ang}
                cx="0"
                cy="-9"
                rx="3.4"
                ry="7.5"
                fill={slot.color}
                transform={`rotate(${ang})`}
                opacity="0.96"
              />
            ))}
            <circle cx="0" cy="0" r="4.8" fill={slot.kind === 'daisy' ? '#F3C74D' : '#FFF1B8'} />
          </g>
        );
    }
  };

  return (
    <section
      className="relative overflow-hidden rounded-[22px] border border-[#E6DCDF] shadow-[0_8px_28px_rgba(26,20,30,0.06)] transition-colors duration-700"
      aria-label="Scenic daily landscape banner"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        setParallax({ x: 0, y: 0 });
        setHoveredSlot(null);
      }}
    >
      <svg
        viewBox="0 0 1020 260"
        className="block h-[220px] w-full sm:h-[250px] lg:h-[268px]"
        preserveAspectRatio="xMidYMax slice"
        role="img"
        aria-label={`Illustrated ${period} sky and flower meadow showing ${habitsDone} of ${habitsTotal} habits blooming`}
      >
        <defs>
          <linearGradient id="dlHeroSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyConfig.skyTop} />
            <stop offset="56%" stopColor={skyConfig.skyMid} />
            <stop offset="100%" stopColor={skyConfig.skyBottom} />
          </linearGradient>
          <radialGradient id="dlHeroHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={skyConfig.sunColor} stopOpacity="0.88" />
            <stop offset="45%" stopColor={skyConfig.sunColor} stopOpacity="0.25" />
            <stop offset="100%" stopColor={skyConfig.sunColor} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dlFireflyGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE88A" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FFE88A" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="dlFlowerGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF0BA" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFF0BA" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sky */}
        <rect x="0" y="0" width="1020" height="260" fill="url(#dlHeroSky)" />

        {/* Stars */}
        {skyConfig.showStars &&
          STARS.map((st, idx) => (
            <circle
              key={idx}
              cx={st.x}
              cy={st.y}
              r={st.r}
              fill="#FFFDF5"
              className="anim-twinkle"
              style={{ animationDelay: st.d }}
              opacity={period === 'night' ? 0.92 : 0.45}
            />
          ))}

        {/* Shooting star streaking across the starry night sky */}
        {period === 'night' && (
          <g transform="translate(260, 38)" className="anim-shooting-star">
            <line x1="-42" y1="-15" x2="0" y2="0" stroke="url(#dlFireflyGlow)" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="0" cy="0" r="2.1" fill="#FFFDF2" />
          </g>
        )}

        {/* Sun */}
        {skyConfig.showSun && (
          <g transform={`translate(${skyConfig.sunX}, ${skyConfig.sunY})`}>
            <circle cx="0" cy="0" r="82" fill="url(#dlHeroHalo)" className="anim-sun-pulse" />
            <circle cx="0" cy="0" r="24" fill={skyConfig.sunColor} />
          </g>
        )}

        {/* Crescent/glowing Moon */}
        {skyConfig.showMoon && (
          <g transform={`translate(${skyConfig.sunX}, ${skyConfig.sunY})`}>
            <circle cx="0" cy="0" r="68" fill="url(#dlHeroHalo)" opacity="0.55" className="anim-sun-pulse" />
            <path d="M 8 -20 A 21 21 0 1 0 21 15 A 17 17 0 1 1 8 -20 Z" fill="#FCF5DD" />
          </g>
        )}

        {/* Fluffy drifting clouds */}
        <g className="anim-drift-slow" opacity={skyConfig.cloudOpacity}>
          <path
            d="M360 72 c0-11 10-19 22-19 c5-12 18-20 32-17 c12-10 32-6 37 9 c11 1 20 10 20 21 c0 11-10 19-22 19 h-67 c-12 0-22-5-22-13z"
            fill={skyConfig.cloudFill}
          />
        </g>
        <g className="anim-drift-alt" opacity={skyConfig.cloudOpacity * 0.85}>
          <path
            d="M625 92 c0-9 8-15 17-15 c4-10 14-16 25-13 c10-8 25-4 29 7 c9 1 16 8 16 17 c0 9-8 14-17 14 h-53 c-10 0-17-4-17-10z"
            fill={skyConfig.cloudFill}
          />
        </g>
        <g className="anim-drift-slow" opacity={skyConfig.cloudOpacity * 0.65} style={{ animationDelay: '3s' }}>
          <path
            d="M140 112 c0-7 6-12 14-12 c3-8 11-12 20-10 c8-6 20-3 23 5 c7 1 13 6 13 13 c0 7-6 11-14 11 h-42 c-8 0-14-3-14-7z"
            fill={skyConfig.cloudFill}
          />
        </g>

        {/* Distant rolling hills with subtle pointer parallax */}
        <g style={{ transform: `translate(${parallax.x * -6}px, ${parallax.y * -2}px)`, transition: 'transform 220ms ease-out' }}>
          <path
            d="M-20 184 Q 180 142 365 176 T 735 168 T 1040 180 L 1040 260 L -20 260 Z"
            fill={skyConfig.hillBack}
            style={{ transition: 'fill 700ms ease' }}
          />
        </g>
        <g style={{ transform: `translate(${parallax.x * -10}px, ${parallax.y * -3}px)`, transition: 'transform 220ms ease-out' }}>
          <path
            d="M-20 198 Q 220 162 490 196 T 1040 186 L 1040 260 L -20 260 Z"
            fill={skyConfig.hillMid}
            style={{ transition: 'fill 700ms ease' }}
          />
        </g>
        <g style={{ transform: `translate(${parallax.x * -14}px, ${parallax.y * -4}px)`, transition: 'transform 220ms ease-out' }}>
          <path
            d="M-20 218 Q 260 196 520 218 T 1040 208 L 1040 260 L -20 260 Z"
            fill={skyConfig.hillFront}
            style={{ transition: 'fill 700ms ease' }}
          />
        </g>

        {/* Fireflies floating gently in 2D at evening & night */}
        {isNightLike &&
          FIREFLIES.map((ff, idx) => (
            <g key={idx} transform={`translate(${ff.x}, ${ff.y})`}>
              <g className="anim-firefly" style={{ animationDelay: ff.d, animationDuration: `${6.2 + (idx % 3) * 1.1}s` }}>
                <circle cx="0" cy="0" r="11" fill="url(#dlFireflyGlow)" />
                <circle cx="0" cy="0" r="2.1" fill="#FFF7C4" />
              </g>
            </g>
          ))}

        {/* Full-width row of interactive illustrated meadow flowers swaying in place */}
        <g>
          {meadowSlots.map((slot, idx) => {
            const stemTopY = 238 - slot.stemH;
            const curveX = idx % 2 === 0 ? -5 : 5;
            return (
              <g
                key={slot.id}
                transform={`translate(${slot.x}, 0)`}
                className="cursor-pointer group"
                onClick={() => (slot.habit && onToggleHabit ? onToggleHabit(slot.habit.id) : onNavigate('habits'))}
                onPointerEnter={() => setHoveredSlot({ name: slot.name, bloomed: slot.bloomed })}
                onPointerLeave={() => setHoveredSlot(null)}
                role="button"
                tabIndex={0}
                aria-label={`${slot.name}: ${slot.bloomed ? 'in bloom' : 'budding'}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (slot.habit && onToggleHabit) onToggleHabit(slot.habit.id);
                    else onNavigate('habits');
                  }
                }}
              >
                <title>{slot.name}</title>
                {/* Nested sway group anchored at root base (0, 240) so CSS rotation never clobbers SVG translate(x, 0) */}
                <g
                  className="anim-sway transition-transform duration-300 group-hover:scale-105"
                  style={{
                    animationDelay: slot.swayDelay,
                    animationDuration: `${4.2 + (idx % 4) * 0.55}s`,
                    transformOrigin: '0px 240px',
                  }}
                >
                  {/* Stem */}
                  <path
                    d={`M0 242 Q ${curveX} ${238 - slot.stemH * 0.5} 0 ${stemTopY}`}
                    fill="none"
                    stroke={isNightLike ? '#315C44' : '#2D5E3A'}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  {/* Leaves */}
                  <path
                    d={`M0 228 Q -12 222 -16 214 Q -6 216 0 226 Z`}
                    fill={isNightLike ? '#326348' : '#3C7549'}
                  />
                  {slot.bloomed && (
                    <path
                      d={`M0 221 Q 12 215 16 207 Q 6 209 0 219 Z`}
                      fill={isNightLike ? '#3F7858' : '#4E8C5B'}
                    />
                  )}
                  {/* Subtle night halo behind bloomed flowers */}
                  {isNightLike && slot.bloomed && (
                    <circle cx="0" cy={stemTopY - 4} r="22" fill="url(#dlFlowerGlow)" className="anim-twinkle" style={{ animationDelay: slot.swayDelay }} />
                  )}
                  {/* Blossom keyed by bloom state so toggling re-triggers the spring bloom animation */}
                  <g key={slot.bloomed ? 'open' : 'bud'} transform={`translate(0, ${stemTopY})`}>
                    {renderBlossom(slot)}
                  </g>
                </g>
              </g>
            );
          })}
        </g>

        {/* Ground grass edge */}
        <path
          d="M0 236 Q 210 228 450 236 T 1020 232 L 1020 260 L 0 260 Z"
          fill={skyConfig.ground}
          style={{ transition: 'fill 700ms ease' }}
        />
      </svg>

      {/* Clean greeting overlay */}
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-xl">
            <h1
              className="font-display text-3xl font-semibold tracking-tight sm:text-[40px] leading-tight"
              style={{ color: skyConfig.textMain, textWrap: 'balance' }}
            >
              {getHeroGreeting(period, userName)}
            </h1>
            <p
              className="mt-1 text-xs sm:text-[13px] font-medium tabular-nums"
              style={{ color: skyConfig.textSub }}
            >
              {dateLabel}
              <span className="mx-1.5 opacity-60">·</span>
              {clockLabel}
              <span className="mx-1.5 opacity-60">·</span>
              {habitsDone} of {habitsTotal} in bloom
            </p>
            {hoveredSlot && (
              <p
                className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium backdrop-blur-md transition-opacity anim-fade-up"
                style={{
                  backgroundColor: isNightLike ? 'rgba(15,23,51,0.65)' : 'rgba(255,255,255,0.82)',
                  color: skyConfig.textMain,
                }}
              >
                <span>{hoveredSlot.name}</span>
                <span className="opacity-65">· {hoveredSlot.bloomed ? 'in bloom (tap to undo)' : 'tap to bloom'}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
