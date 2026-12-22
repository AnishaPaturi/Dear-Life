import React, { useEffect, useState } from 'react';
import { Square } from 'lucide-react';

const DURATIONS = [1, 3, 5, 10] as const;

type Phase = 'inhale' | 'hold' | 'exhale';

const PHASE_COPY: Record<Phase, string> = {
  inhale: 'Breathe in',
  hold: 'Hold gently',
  exhale: 'Breathe out',
};

export const BreatheWidget: React.FC = () => {
  const [minutes, setMinutes] = useState<number>(3);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [phase, setPhase] = useState<Phase>('inhale');

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        const elapsed = minutes * 60 - (prev - 1);
        const cycle = elapsed % 12; // 4s inhale, 4s hold, 4s exhale
        setPhase(cycle < 4 ? 'inhale' : cycle < 8 ? 'hold' : 'exhale');
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, minutes]);

  const start = () => {
    setSecondsLeft(minutes * 60);
    setPhase('inhale');
    setRunning(true);
  };

  const stop = () => {
    setRunning(false);
    setSecondsLeft(0);
  };

  const totalSeconds = minutes * 60;
  const elapsed = running ? Math.max(0, totalSeconds - secondsLeft) : 0;
  const progress = running ? elapsed / Math.max(1, totalSeconds) : 0;
  const cycleCount = running ? Math.floor(elapsed / 12) + 1 : 0;
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const scaleClass = !running
    ? 'scale-100'
    : phase === 'inhale'
      ? 'scale-115'
      : phase === 'hold'
        ? 'scale-115'
        : 'scale-95';

  const r = 64;
  const circ = 2 * Math.PI * r;

  return (
    <div className="flex h-full flex-col justify-between rounded-[22px] border border-[#CFE4DC] bg-[#E8F4EF] p-5 text-[#223B34]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-[#1E3B33]">Breathe</h2>
          <p className="text-[11px] text-[#4C7065] tabular-nums">
            {running ? `Cycle ${cycleCount} · ${mins}:${secs} left` : '4–4–4 calm breathing'}
          </p>
        </div>
        {running && (
          <button
            type="button"
            onClick={stop}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-[#1E3B33] hover:bg-white"
            aria-label="Stop breathing exercise"
          >
            <Square className="h-3 w-3 fill-current" />
          </button>
        )}
      </div>

      {/* Concentric calming breathing circles + live sweeping SVG progress ring */}
      <div className="my-5 flex items-center justify-center">
        <div className="relative flex h-40 w-40 items-center justify-center">
          <div
            className={`absolute inset-0 rounded-full bg-[#BFE0D4]/50 transition-transform duration-[4000ms] ease-in-out ${
              running ? scaleClass : 'anim-breathe-idle'
            }`}
          />
          <div
            className={`absolute inset-3 rounded-full bg-[#9ED0BF]/50 transition-transform duration-[4000ms] ease-in-out ${
              running ? scaleClass : 'anim-breathe-idle'
            }`}
            style={!running ? { animationDelay: '0.6s' } : undefined}
          />
          <svg viewBox="0 0 144 144" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="72" cy="72" r={r} fill="none" stroke="#244E43" strokeOpacity="0.12" strokeWidth="3.5" />
            <circle
              cx="72"
              cy="72"
              r={r}
              fill="none"
              stroke="#244E43"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - progress)}
              style={{ transition: 'stroke-dashoffset 1000ms linear' }}
            />
          </svg>
          <button
            type="button"
            onClick={running ? stop : start}
            className="relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full bg-[#244E43] text-white shadow-[0_8px_22px_rgba(36,78,67,0.22)] transition-transform duration-300 hover:scale-105 active:scale-95"
          >
            <span className="font-display text-sm font-medium">
              {running ? PHASE_COPY[phase] : 'Begin'}
            </span>
            {running && <span className="mt-0.5 text-[10px] opacity-80 tabular-nums">{mins}:{secs}</span>}
          </button>
        </div>
      </div>

      {/* Duration selector */}
      <div className="grid grid-cols-4 gap-1.5">
        {DURATIONS.map((m) => {
          const active = minutes === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMinutes(m);
                if (running) {
                  setSecondsLeft(m * 60);
                  setPhase('inhale');
                }
              }}
              className={`rounded-lg py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-[#244E43] text-white'
                  : 'bg-white/70 text-[#2E554A] hover:bg-white'
              }`}
            >
              {m} min
            </button>
          );
        })}
      </div>
    </div>
  );
};
