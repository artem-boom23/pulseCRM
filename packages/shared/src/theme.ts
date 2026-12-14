// PULSE — единый источник дизайн-токенов.
// Импортируется и веб-панелью, и мобильным приложением, чтобы продукт
// выглядел как одна вещь. Меняем цвет/тайминг здесь — меняется везде.

export const tokens = {
  color: {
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
    lime: '#d8fb2e',     // главный акцент
    limeDark: '#a6c620',
    teal: '#36e6c6',     // вторичный акцент / позитив
    coral: '#ff5b39',    // тревога / деньги под риском
  },
  radius: { sm: 11, md: 16, lg: 20, xl: 26 },
  space: (n: number) => n * 4,
  motion: {
    ease: 'cubic-bezier(.22,.85,.24,1)',
    fast: 180,
    base: 320,
    slow: 800,
  },
  font: {
    // На вебе — Clash Display / Satoshi (Fontshare), JetBrains Mono (Google).
    // В Expo подключаются через expo-font под теми же именами.
    display: 'ClashDisplay',
    body: 'Satoshi',
    mono: 'JetBrainsMono',
  },
} as const;

export type Tokens = typeof tokens;
