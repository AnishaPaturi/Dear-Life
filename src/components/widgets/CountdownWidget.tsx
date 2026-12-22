import React, { useEffect, useState } from 'react';

function getCountdownParts(now: Date) {
  const nextYear = now.getFullYear() + 1;
  const target = new Date(nextYear, 0, 1, 0, 0, 0, 0);
  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { nextYear, days, hours, minutes, seconds };
}

export const CountdownWidget: React.FC = () => {
  const [parts, setParts] = useState(() => getCountdownParts(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setParts(getCountdownParts(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const paddedDays = String(parts.days).padStart(2, '0');
  const digits = paddedDays.split('');
  const hh = String(parts.hours).padStart(2, '0');
  const mm = String(parts.minutes).padStart(2, '0');
  const ss = String(parts.seconds).padStart(2, '0');

  return (
    <div className="flex h-full flex-col items-center justify-between rounded-[22px] border border-[#421F24] bg-[#241114] p-5 text-[#F9EFEA] shadow-sm">
      <div className="flex w-full items-center justify-between">
        <p className="text-[11px] font-medium text-[#D6B7BA]">New Year · {parts.nextYear}</p>
        <span className="h-2 w-2 rounded-full bg-[#E6C47F] animate-pulse" aria-hidden="true" />
      </div>

      {/* Mechanical split-flap flip clock digits */}
      <div className="my-3 flex items-center justify-center gap-2">
        {digits.map((digit, idx) => (
          <div
            key={`${idx}-${digit}`}
            className="anim-flip-tick relative flex h-24 w-16 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#170A0C] shadow-[0_8px_18px_rgba(0,0,0,0.45)] sm:h-28 sm:w-20"
            style={{ animationDelay: `${idx * 100}ms` }}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/12 to-white/[0.02]" />
            <span className="font-display relative z-10 text-5xl font-semibold tracking-tight text-[#FFF8F5] tabular-nums sm:text-6xl">
              {digit}
            </span>
            <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-black/75 shadow-[0_1px_0_rgba(255,255,255,0.08)]" />
          </div>
        ))}
      </div>

      <div className="text-center">
        <p className="text-xs font-medium text-[#D6B7BA] tabular-nums">
          {parts.days === 1 ? 'day left' : 'days left'}
        </p>
        <p className="mt-1 font-mono text-xs tracking-wider text-[#F4D9A2]/85 tabular-nums">
          {hh}:{mm}:{ss}
        </p>
      </div>
    </div>
  );
};
