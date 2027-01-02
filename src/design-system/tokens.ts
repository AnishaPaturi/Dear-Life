// Centralized Design Tokens for Dear, Life and Nourishment
// Preserves the approved Dear, Life warm ivory/parchment & deep burgundy/red aesthetic.

export const DEAR_LIFE_TOKENS = {
  colors: {
    ivory: '#FDFBF9',
    parchment: '#F8F2EE',
    parchmentWarm: '#F3EAEB',
    blush: '#EFE6E7',
    crimson: '#9E1B24',
    burgundy: '#7A1219',
    roseAccent: '#C94A52',
    roseSoft: '#F3D8D6',
    ink: '#2C181A',
    inkMuted: '#6E5658',
    border: '#E6D6D7',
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
    soft: '0 4px 20px -2px rgba(44, 24, 26, 0.06)',
    card: '0 8px 30px -4px rgba(158, 27, 36, 0.08)',
  },
  animation: {
    fastMs: 150,
    normalMs: 260,
    slowMs: 420,
  },
} as const;
