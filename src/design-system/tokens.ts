// Centralized Design Tokens for Dear, Life and Nourishment
// Pink sanctuary palette; semantic sage, amber and blue remain unchanged.

export const PINK_SANCTUARY = {
  day: { canvas: '#FFF4F8', surface: '#FFFAFD', ink: '#4D263B', muted: '#79546A', action: '#A13B63', onAction: '#FFFFFF' },
  night: { canvas: '#241721', surface: '#392530', ink: '#FFF1F7', muted: '#DFBCCC', action: '#A13B63', onAction: '#FFFFFF' },
} as const;

export const DEAR_LIFE_TOKENS = {
  colors: {
    ivory: '#FFFAFD',
    parchment: '#FFF4F8',
    parchmentWarm: '#FBE7EF',
    blush: '#FCEBF3',
    crimson: '#A13B63',
    burgundy: '#7D284D',
    roseAccent: '#C96D92',
    roseSoft: '#F1C5D6',
    ink: '#4D263B',
    inkMuted: '#79546A',
    border: '#EACBD9',
    sage: '#4A7C59',
    sageSoft: '#E7F0EA',
    amber: '#B4690E',
    amberSoft: '#FDF3E6',
    slateBlue: '#3B6E8C',
    slateSoft: '#EAF1F5',
  },
  typography: {
    display: "'Fraunces', Georgia, serif",
    sans: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    mono: "'JetBrains Mono', monospace",
  },
  radii: {
    sm: '0.5rem',
    md: '0.875rem',
    lg: '1.25rem',
    xl: '1.75rem',
    pill: '9999px',
  },
  shadows: {
    soft: '0 4px 20px -2px rgba(77, 38, 59, 0.06)',
    card: '0 8px 30px -4px rgba(161, 59, 99, 0.08)',
  },
  animation: {
    fastMs: 150,
    normalMs: 260,
    slowMs: 420,
  },
} as const;
