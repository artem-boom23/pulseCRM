// Тема мобильного приложения. Палитра и тайминги совпадают с дизайн-эталоном
// (design/pulse-final.html) и общими токенами (@pulse/shared theme.ts).
export const theme = {
  colors: {
    bg: '#07080a',
    bg2: '#0c0e11',
    panel: '#0f1316',
    panelHi: '#151a1e',
    panel2: '#171c20',
    line: '#21262b',
    line2: '#2c333a',
    text: '#f4f8f6',
    muted: '#8a929a',
    dim: '#535c64',
    accent: '#d8fb2e',   // лайм — главный
    accentDark: '#a6c620',
    teal: '#36e6c6',     // позитив / статусы
    coral: '#ff5b39',    // тревога / деньги под риском
  },
  radius: { sm: 11, md: 16, lg: 20, xl: 26 },
  spacing: (n: number) => n * 4,
  // Шрифты подключаются через expo-font в App.tsx; имена совпадают с вебом
  font: {
    display: 'ClashDisplay',
    body: 'Satoshi',
    mono: 'JetBrainsMono',
    h1: { fontSize: 28, fontWeight: '700' as const },
    h2: { fontSize: 20, fontWeight: '700' as const },
    body15: { fontSize: 15, fontWeight: '500' as const },
    small: { fontSize: 13, fontWeight: '500' as const },
  },
  motion: { ease: [0.22, 0.85, 0.24, 1] as const, fast: 180, base: 320, slow: 800 },
};
