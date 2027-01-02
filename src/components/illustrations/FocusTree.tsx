import React from 'react';

interface FocusTreeProps {
  /** 0..1 ratio of elapsed focus session */
  progress: number;
  isRunning?: boolean;
  size?: 'sm' | 'lg';
}

export const FocusTree: React.FC<FocusTreeProps> = ({ progress, isRunning = false, size = 'lg' }) => {
  const p = Math.max(0, Math.min(1, progress));
  const stage =
    p >= 0.72 ? 4 : p >= 0.45 ? 3 : p >= 0.22 ? 2 : p >= 0.08 ? 1 : 0;

  const trunkScale = 0.48 + p * 0.52;
  const canopyScale = stage === 0 ? 0 : Math.max(0.55, Math.min(1, 0.55 + p * 0.45));
  const dim = size === 'sm' ? 'h-44 w-44' : 'h-60 w-60';

  return (
    <div className="flex flex-col items-center justify-center">
      <svg viewBox="0 0 220 200" className={`${dim} dl-focus-tree max-w-full`} role="img" aria-label={`Focus cherry blossom tree at ${Math.round(p * 100)}% growth`}>
        {/* Soft meadow hill base */}
        <g className="dl-focus-stars" aria-hidden="true">{Array.from({length:18},(_,i)=><circle key={i} cx={12+(i*37)%196} cy={12+(i*23)%115} r={i%3===0?1.5:0.8} fill="#e0d5ff" opacity={0.45+(i%3)*0.2}/>)}</g>
        <ellipse cx="110" cy="176" rx="76" ry="14" fill="#DCEBD9" />
        <ellipse cx="110" cy="174" rx="58" ry="10" fill="#BBD8B7" opacity="0.7" />
        <circle cx="80" cy="170" r="2.5" fill="#F29EB2" opacity="0.7" />
        <circle cx="138" cy="172" r="2.2" fill="#F29EB2" opacity="0.65" />
        <circle cx="122" cy="178" r="2.6" fill="#F7C2CE" opacity="0.8" />

        {/* Falling fluttering sakura petals */}
        {stage >= 1 && (
          <>
            {[
              { x: 76, y: 92, rx: 3.4, ry: 1.9, fill: '#F2A4B7', d: '0s', dur: '5.4s' },
              { x: 132, y: 84, rx: 3.1, ry: 1.8, fill: '#F6BECB', d: '1.1s', dur: '6.1s' },
              { x: 112, y: 98, rx: 2.8, ry: 1.6, fill: '#EB8FA6', d: '2.2s', dur: '5.8s' },
              { x: 150, y: 96, rx: 3.2, ry: 1.8, fill: '#F8CED8', d: '3.0s', dur: '6.4s' },
              { x: 94, y: 88, rx: 2.7, ry: 1.6, fill: '#EC98AF', d: '3.9s', dur: '5.2s' },
              { x: 124, y: 102, rx: 3.0, ry: 1.7, fill: '#F5B8C8', d: '4.6s', dur: '6.0s' },
            ].map((pt, i) => (
              <g key={i} transform={`translate(${pt.x}, ${pt.y})`}>
                <ellipse
                  cx="0"
                  cy="0"
                  rx={pt.rx}
                  ry={pt.ry}
                  fill={pt.fill}
                  className="anim-petal-fall"
                  style={{ animationDelay: pt.d, animationDuration: pt.dur }}
                />
              </g>
            ))}
          </>
        )}

        {/* Tree with gentle continuous breeze sway */}
        <g transform="translate(110, 170)">
          <g
            className="anim-sway"
            style={{
              animationDuration: isRunning ? '3.8s' : '6.8s',
              transformOrigin: '0px 0px',
            }}
          >
            <g transform="translate(-110, -170)">
          {/* Bark trunk & branches */}
          <g transform={`translate(110, 170) scale(${trunkScale})`}>
            <path
              d="M-11 0 Q -6 -32 -4 -76 L 4 -76 Q 6 -32 11 0 Z"
              fill="#6C493D"
            />
            <path d="M-2 -38 Q -22 -58 -36 -74" fill="none" stroke="#6C493D" strokeWidth="6" strokeLinecap="round" />
            <path d="M2 -44 Q 24 -62 36 -76" fill="none" stroke="#6C493D" strokeWidth="5.4" strokeLinecap="round" />
            <path d="M-1 -64 Q -10 -86 -14 -100" fill="none" stroke="#6C493D" strokeWidth="4.2" strokeLinecap="round" />
          </g>

          {/* Sprout for fresh zero state */}
          {stage === 0 && (
            <g transform="translate(110, 140)">
              <path d="M0 0 Q -14 -10 -18 -2 Q -9 6 0 0 Z" fill="#6D9B6E" />
              <path d="M0 0 Q 14 -10 18 -2 Q 9 6 0 0 Z" fill="#4E7A56" />
            </g>
          )}

          {/* Lush Sakura Blossom Canopy */}
          {canopyScale > 0 && (
            <g
              transform={`translate(110, ${102 - canopyScale * 14}) scale(${canopyScale})`}
              style={{ transition: 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            >
              {/* Subtle green base leaves peeking behind blossoms */}
              <circle cx="-36" cy="24" r="18" fill="#77A376" opacity="0.88" />
              <circle cx="38" cy="22" r="17" fill="#6A986A" opacity="0.88" />

              {/* Soft pink cherry blossom puffs */}
              <circle cx="-34" cy="4" r="28" fill="#E88CA5" />
              <circle cx="34" cy="2" r="29" fill="#EC98AF" />
              <circle cx="0" cy="-16" r="36" fill="#F2B2C2" />
              <circle cx="-22" cy="-20" r="24" fill="#F7CBD6" opacity="0.95" />
              <circle cx="24" cy="-18" r="25" fill="#F7CBD6" opacity="0.92" />
              <circle cx="0" cy="10" r="28" fill="#E27A96" opacity="0.85" />
              <circle cx="-12" cy="12" r="18" fill="#F5B8C8" opacity="0.9" />
              <circle cx="14" cy="14" r="17" fill="#F8D2DC" opacity="0.9" />

              {/* Crisp crimson-rose accents */}
              <circle cx="-28" cy="-4" r="5" fill="#FFFFFF" opacity="0.72" />
              <circle cx="18" cy="-24" r="5.5" fill="#FFFFFF" opacity="0.65" />
              <circle cx="-6" cy="-32" r="4.5" fill="#D45A79" opacity="0.55" />
              <circle cx="26" cy="10" r="4.5" fill="#D45A79" opacity="0.5" />
              <circle cx="-22" cy="16" r="4" fill="#FFFFFF" opacity="0.65" />
              <circle cx="6" cy="-6" r="5" fill="#FFFFFF" opacity="0.6" />
            </g>
          )}
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
