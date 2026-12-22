import React from 'react';

interface FinanceWalletProps {
  /** Increment to replay the in/out money animation. */
  animationKey: number;
  /** 'in' for earnings going into the wallet, 'out' for spendings leaving it. */
  direction: 'idle' | 'in' | 'out';
  /** Display symbol shown on notes/coins (defaults to ₹). */
  symbol?: string;
  size?: 'sm' | 'md';
}

/**
 * Storybook leather wallet illustration with live animations:
 * - Earnings: notes & coins arc into the wallet slot with a gentle catch bounce.
 * - Spendings: notes & coins float out of the wallet slot.
 */
export const FinanceWallet: React.FC<FinanceWalletProps> = ({
  animationKey,
  direction,
  symbol = '₹',
  size = 'md',
}) => {
  const sizeClass = size === 'sm' ? 'h-28 w-36' : 'h-36 w-44';
  const isIn = direction === 'in' && animationKey > 0;
  const isOut = direction === 'out' && animationKey > 0;

  return (
    <div className="relative flex items-center justify-center select-none" aria-hidden="true">
      <svg viewBox="0 0 180 156" className={`${sizeClass} overflow-visible`}>
        <defs>
          <linearGradient id="dlWalletLeather" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9E2433" />
            <stop offset="100%" stopColor="#6D1622" />
          </linearGradient>
          <linearGradient id="dlWalletFlap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B62D3E" />
            <stop offset="100%" stopColor="#7A1826" />
          </linearGradient>
          <linearGradient id="dlRupeeNoteIn" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#78A87E" />
            <stop offset="100%" stopColor="#4A7A58" />
          </linearGradient>
          <linearGradient id="dlRupeeNoteOut" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DF8366" />
            <stop offset="100%" stopColor="#B95443" />
          </linearGradient>
          <linearGradient id="dlBrassCoin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F8DE94" />
            <stop offset="100%" stopColor="#CE9C3A" />
          </linearGradient>
          <clipPath id="dlWalletSlotClip">
            <rect x="0" y="-40" width="180" height="122" />
          </clipPath>
        </defs>

        {/* Soft ground shadow */}
        <ellipse cx="90" cy="142" rx="56" ry="7" fill="#3A1518" opacity="0.12" />

        {/* Subtle status halo during animation */}
        {isIn && (
          <circle
            key={`halo-in-${animationKey}`}
            cx="90"
            cy="96"
            r="52"
            fill="#5B9A76"
            opacity="0.14"
            className="anim-jar-ripple"
            style={{ animationDelay: '0.35s' }}
          />
        )}
        {isOut && (
          <circle
            key={`halo-out-${animationKey}`}
            cx="90"
            cy="96"
            r="52"
            fill="#D96B43"
            opacity="0.12"
            className="anim-jar-ripple"
            style={{ animationDelay: '0.1s' }}
          />
        )}

        {/* Animated wallet group */}
        <g
          key={`wallet-body-${direction}-${animationKey}`}
          className={
            isIn ? 'anim-wallet-bounce-in' : isOut ? 'anim-wallet-bounce-out' : undefined
          }
        >
          {/* Back interior pocket rim */}
          <rect
            x="30"
            y="66"
            width="120"
            height="68"
            rx="14"
            fill="#4B0E17"
          />

          {/* Always-visible peeking rupee note inside wallet */}
          <g transform="translate(52, 58) rotate(-5)">
            <rect width="58" height="30" rx="4" fill="#63966F" stroke="#E4F1E7" strokeWidth="1" />
            <text
              x="29"
              y="19"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="#F6FBF7"
            >
              {symbol}
            </text>
          </g>
          <g transform="translate(76, 61) rotate(4)">
            <rect width="54" height="28" rx="4" fill="#8BB28C" stroke="#EEF6EE" strokeWidth="1" />
            <text
              x="27"
              y="18"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#FFFFFF"
            >
              {symbol}
            </text>
          </g>

          {/* Moving notes & coins clipped neatly to enter/exit the top wallet slot */}
          <g clipPath="url(#dlWalletSlotClip)">
            {isIn && (
              <g key={`money-in-${animationKey}`}>
                {/* Primary incoming note */}
                <g className="anim-wallet-note-in">
                  <g transform="translate(54, 48)">
                    <rect
                      width="60"
                      height="32"
                      rx="5"
                      fill="url(#dlRupeeNoteIn)"
                      stroke="#EBF5ED"
                      strokeWidth="1.2"
                    />
                    <circle cx="30" cy="16" r="9.5" fill="none" stroke="#EBF5ED" strokeWidth="1" opacity="0.7" />
                    <text
                      x="30"
                      y="20.5"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {symbol}
                    </text>
                  </g>
                </g>
                {/* Second staggered incoming note */}
                <g className="anim-wallet-note-in" style={{ animationDelay: '0.16s' }}>
                  <g transform="translate(78, 52)">
                    <rect
                      width="48"
                      height="26"
                      rx="4"
                      fill="#6BA079"
                      stroke="#F1F8F2"
                      strokeWidth="1"
                    />
                    <text
                      x="24"
                      y="17.5"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {symbol}
                    </text>
                  </g>
                </g>
                {/* Incoming brass coin */}
                <g className="anim-wallet-coin-in" style={{ animationDelay: '0.08s' }}>
                  <circle cx="96" cy="58" r="11" fill="url(#dlBrassCoin)" stroke="#FFF3C6" strokeWidth="1.5" />
                  <text
                    x="96"
                    y="62.5"
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="#6E4A08"
                  >
                    {symbol}
                  </text>
                </g>
              </g>
            )}

            {isOut && (
              <g key={`money-out-${animationKey}`}>
                {/* Primary outgoing note */}
                <g className="anim-wallet-note-out">
                  <g transform="translate(56, 52)">
                    <rect
                      width="60"
                      height="32"
                      rx="5"
                      fill="url(#dlRupeeNoteOut)"
                      stroke="#FDEEE9"
                      strokeWidth="1.2"
                    />
                    <circle cx="30" cy="16" r="9.5" fill="none" stroke="#FDEEE9" strokeWidth="1" opacity="0.75" />
                    <text
                      x="30"
                      y="20.5"
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="700"
                      fill="#FFFFFF"
                    >
                      {symbol}
                    </text>
                  </g>
                </g>
                {/* Staggered outgoing coin */}
                <g className="anim-wallet-coin-out" style={{ animationDelay: '0.1s' }}>
                  <circle cx="88" cy="58" r="10.5" fill="url(#dlBrassCoin)" stroke="#FFF3C6" strokeWidth="1.5" />
                  <text
                    x="88"
                    y="62.5"
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight="700"
                    fill="#6E4A08"
                  >
                    {symbol}
                  </text>
                </g>
              </g>
            )}
          </g>

          {/* Front leather body */}
          <rect
            x="28"
            y="72"
            width="124"
            height="68"
            rx="15"
            fill="url(#dlWalletLeather)"
          />
          {/* Subtle top sheen along leather edge */}
          <path
            d="M42 74 H138"
            stroke="#DF8691"
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.4"
          />
          {/* Dashed stitch border */}
          <rect
            x="35"
            y="79"
            width="110"
            height="54"
            rx="11"
            fill="none"
            stroke="#F2C8CC"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.45"
          />

          {/* Side strap flap & brass button clasp */}
          <path
            d="M118 93 H156 A8 8 0 0 1 164 101 V111 A8 8 0 0 1 156 119 H118 A13 13 0 0 1 118 93 Z"
            fill="url(#dlWalletFlap)"
            stroke="#59101A"
            strokeWidth="1"
          />
          <circle cx="122" cy="106" r="7" fill="url(#dlBrassCoin)" stroke="#6B480A" strokeWidth="1" />
          <circle cx="122" cy="106" r="2.6" fill="#FCEBB8" opacity="0.7" />

          {/* Tiny embossed emblem on left corner */}
          <text
            x="56"
            y="112"
            fontSize="15"
            fontWeight="600"
            fill="#F6D5D8"
            opacity="0.55"
            fontFamily="Georgia, serif"
          >
            {symbol}
          </text>
        </g>
      </svg>
    </div>
  );
};
