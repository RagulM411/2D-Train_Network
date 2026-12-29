/**
 * Centralized visual design tokens for G0084 Canvas 2D rendering.
 */
export const THEME = {
  canvas: {
    bg: '#080c12',
    gridMinor: 'rgba(56, 189, 248, 0.05)',
    gridMajor: 'rgba(56, 189, 248, 0.11)',
    gridSize: 40,
  },
  track: {
    ballast: '#161f2c',
    sleeper: '#273549',
    rail: '#94a3b8',
    railHighlight: '#cbd5e1',
  },
  junction: {
    idle: '#38bdf8',
    occupied: '#f59e0b',
    ring: '#080c12',
    glow: 'rgba(56, 189, 248, 0.35)',
  },
  station: {
    padBg: '#111924',
    text: '#080c12',
    colors: {
      NORTHGATE: '#38bdf8',
      CENTRAL: '#facc15',
      HARBOUR: '#a855f7',
    },
  },
  train: {
    body: '#e2e8f0',
    cab: '#1e293b',
    headlight: 'rgba(253, 224, 71, 0.45)',
    border: '#0f172a',
  },
  typography: {
    mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    sans: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
  },
};
