import React from 'react';

interface SavingsJarProps {
  /** Progress ratio 0..1 across all savings goals. */
  ratio: number;
  /** Increment to replay the lid-open + coin drop animation. */
  animationKey: number;
  /** Display symbol shown on coins (defaults to ₹). */
  symbol?: string;
  size?: 'sm' | 'md';
}

const STATIC_COINS = [
  { cx: 58, cy: 146, rx: 10, ry: 4.2, minRatio: 0.01 },
  { cx: 79, cy: 147, rx: 10, ry: 4.2, minRatio: 0.06 },
  { cx: 100, cy: 146, rx: 10, ry: 4.2, minRatio: 0.12 },
  { cx: 68, cy: 138, rx: 10, ry: 4.2, minRatio: 0.2 },
  { cx: 90, cy: 139, rx: 10, ry: 4.2, minRatio: 0.28 },
  { cx: 58, cy: 130, rx: 9.5, ry: 4, minRatio: 0.38 },
  { cx: 79, cy: 131, rx: 10, ry: 4.2, minRatio: 0.48 },
  { cx: 101, cy: 130, rx: 9.5, ry: 4, minRatio: 0.58 },
  { cx: 69, cy: 122, rx: 9.5, ry: 4, minRatio: 0.7 },
  { cx: 91, cy: 122, rx: 9.5, ry: 4, minRatio: 0.84 },
];

/**
 * Storybook glass savings jar illustration.
 * When savings are added, the brass lid lifts open and ₹ coins & folded notes
 * drop into the jar with a soft ripple as the fill rises.
 */
export const SavingsJar: React.FC<SavingsJarProps> = ({
  ratio,
  animationKey,
  symbol = '₹',
  size = 'md',
}) => {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  const sizeClass = size === 'sm' ? 'h-28 w-28' : 'h-36 w-36';
  const fillHeight = Math.max(clamped > 0 ? 14 : 0, clamped * 92);
  const liquidTopY = 152 - fillHeight;
  const isAnimating = animationKey > 0;

  return (
    <div className="relative flex items-center justify-center select-none" aria-hidden="true">
      <svg viewBox="0 0 160 170" className={`${sizeClass} overflow-visible`}>
        <defs>
          <clipPath id="dlSavingsJarClip">
            <path d="M52 54 Q40 64 40 80 V138 Q40 154 56 154 H104 Q120 154 120 138 V80 Q120 64 108 54 Z" />
          </clipPath>
          <linearGradient id="dlJarLiquid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94BE99" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#4E7A61" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id="dlJarCoinGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FBE5A2" />
            <stop offset="100%" stopColor="#C99635" />
          </linearGradient>
          <linearGradient id="dlJarLidGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DFBC70" />
            <stop offset="100%" stopColor="#A97B2B" />
          </linearGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="80" cy="158" rx="44" ry="6" fill="#3A1518" opacity="0.12" />

        {/* Glass interior background */}
        <path
          d="M52 54 Q40 64 40 80 V138 Q40 154 56 154 H104 Q120 154 120 138 V80 Q120 64 108 54 Z"
          fill="#F4F7F3"
          opacity="0.88"
        />

        {/* Animated liquid fill & resting coins clipped inside jar */}
        <g clipPath="url(#dlSavingsJarClip)">
          {/* Soft rising savings tint */}
          <g
            style={{
              transform: `translateY(${liquidTopY}px)`,
              transition: 'transform 700ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <rect x="36" y="0" width="88" height="120" fill="url(#dlJarLiquid)" />
            <ellipse cx="80" cy="0" rx="42" ry="5" fill="#B2D3B6" opacity="0.55" />
          </g>

          {/* Ripple ring when a coin drops in */}
          {isAnimating && (
            <ellipse
              key={`ripple-${animationKey}`}
              cx="80"
              cy={Math.max(76, Math.min(144, liquidTopY + 2))}
              rx="22"
              ry="4.5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              className="anim-jar-ripple"
            />
          )}

          {/* Stacked ₹ coins accumulated at the bottom */}
          {STATIC_COINS.filter((c) => clamped >= c.minRatio).map((c, idx) => (
            <g key={idx}>
              <ellipse
                cx={c.cx}
                cy={c.cy + 2}
                rx={c.rx}
                ry={c.ry}
                fill="#9A7020"
                opacity="0.7"
              />
              <ellipse
                cx={c.cx}
                cy={c.cy}
                rx={c.rx}
                ry={c.ry}
                fill="url(#dlJarCoinGrad)"
                stroke="#FFF3C8"
                strokeWidth="0.9"
              />
            </g>
          ))}
        </g>

        {/* Falling ₹ coins & folded note animation */}
        {isAnimating && (
          <g key={`jar-drop-${animationKey}`}>
            <g className="anim-jar-note-drop" style={{ animationDelay: '0.06s' }}>
              <g transform="translate(61, 48) rotate(-8)">
                <rect
                  width="38"
                  height="22"
                  rx="4"
                  fill="#5F966E"
                  stroke="#EAF5EC"
                  strokeWidth="1"
                />
                <text
                  x="19"
                  y="15"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#FFFFFF"
                >
                  {symbol}
                </text>
              </g>
            </g>
            <g className="anim-jar-coin-drop" style={{ animationDelay: '0.18s' }}>
              <circle cx="84" cy="48" r="10.5" fill="url(#dlJarCoinGrad)" stroke="#FFF4CE" strokeWidth="1.4" />
              <text
                x="84"
                y="52.5"
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="700"
                fill="#6E4A08"
              >
                {symbol}
              </text>
            </g>
            <g className="anim-jar-coin-drop" style={{ animationDelay: '0.32s' }}>
              <circle cx="70" cy="44" r="8.5" fill="url(#dlJarCoinGrad)" stroke="#FFF4CE" strokeWidth="1.2" />
              <text
                x="70"
                y="47.8"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill="#6E4A08"
              >
                {symbol}
              </text>
            </g>
          </g>
        )}

        {/* Jar paper label badge */}
        <g>
          <rect
            x="55"
            y="88"
            width="50"
            height="28"
            rx="6"
            fill="#FFFDF9"
            stroke="#D9C8B6"
            strokeWidth="1"
            opacity="0.92"
          />
          <text
            x="80"
            y="101"
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="600"
            fill="#6C565A"
            letterSpacing="0.06em"
          >
            SAVINGS
          </text>
          <text
            x="80"
            y="112"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#4E7A61"
          >
            {Math.round(clamped * 100)}%
          </text>
        </g>

        {/* Glass highlights */}
        <path
          d="M50 74 Q47 92 49 136"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
          opacity="0.62"
        />
        <path
          d="M111 76 Q113 94 111 112"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.4"
        />

        {/* Jar glass rim & body outline */}
        <path
          d="M52 54 Q40 64 40 80 V138 Q40 154 56 154 H104 Q120 154 120 138 V80 Q120 64 108 54 Z"
          fill="none"
          stroke="#A89894"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect
          x="50"
          y="46"
          width="60"
          height="10"
          rx="4"
          fill="#EBF1EC"
          stroke="#A89894"
          strokeWidth="1.8"
        />

        {/* Brass lid that lifts open during saving drop */}
        <g key={`lid-${animationKey}`} className={isAnimating ? 'anim-jar-lid-open' : undefined}>
          <rect
            x="47"
            y="36"
            width="66"
            height="13"
            rx="4"
            fill="url(#dlJarLidGrad)"
            stroke="#7B561B"
            strokeWidth="1.4"
          />
          <line x1="57" y1="39" x2="57" y2="46" stroke="#7B561B" strokeWidth="1" opacity="0.45" />
          <line x1="68" y1="39" x2="68" y2="46" stroke="#7B561B" strokeWidth="1" opacity="0.45" />
          <line x1="80" y1="39" x2="80" y2="46" stroke="#7B561B" strokeWidth="1" opacity="0.45" />
          <line x1="92" y1="39" x2="92" y2="46" stroke="#7B561B" strokeWidth="1" opacity="0.45" />
          <line x1="103" y1="39" x2="103" y2="46" stroke="#7B561B" strokeWidth="1" opacity="0.45" />
        </g>
      </svg>
    </div>
  );
};
