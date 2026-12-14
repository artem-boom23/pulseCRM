// Мост дизайн-токенов в CSS-переменные для веб-панелей (owner + superadmin).
import { tokens } from '@pulse/shared';

export const cssVars = `
  --bg:${tokens.color.bg}; --panel:${tokens.color.panel}; --panel-hi:${tokens.color.panelHi};
  --line:${tokens.color.line}; --text:${tokens.color.text}; --muted:${tokens.color.muted};
  --lime:${tokens.color.lime}; --teal:${tokens.color.teal}; --coral:${tokens.color.coral};
`;
export { tokens };
