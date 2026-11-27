// Ícones SVG inline. Strings estáticas.

const svg = (body, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true" focusable="false">${body}</svg>`;

// Símbolo Global Adventures: 8 pontos em anel (a 22,5° + 45°·k)
const LOGO_DOTS = Array.from({ length: 8 }, (_, k) => {
  const a = ((22.5 + 45 * k) * Math.PI) / 180;
  const x = (24 + 15 * Math.cos(a)).toFixed(2);
  const y = (24 + 15 * Math.sin(a)).toFixed(2);
  return `<circle cx="${x}" cy="${y}" r="4.5" style="--i:${k}"/>`;
}).join('');

export const icons = {
  logo: svg(`<g fill="#E5E145">${LOGO_DOTS}</g>`, '0 0 48 48'),
  menu: svg('<path d="M4 6.5h16M4 12h16M4 17.5h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'),
  chevron: svg('<path d="M14.5 5 7.5 12l7 7" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  flame: svg('<path d="M12.5 2.2c.4 3-1.2 4.6-2.7 6.2C8.3 10 7 11.6 7 14.2A5.4 5.4 0 0 0 12.3 20 5.6 5.6 0 0 0 18 14.4c0-3.3-1.7-5.3-3-6.8-.2 1.6-.9 2.6-1.9 3.1.6-3-.1-6.3-.6-8.5Z" fill="currentColor"/><path d="M12.4 20c-1.8 0-3-1.3-3-3 0-1.8 1.4-2.7 2.3-4 .3 1.2 1 1.7 1.8 2 .3-.7.4-1.4.3-2.1 1.1 1 1.7 2.3 1.7 3.6 0 2-1.4 3.5-3.1 3.5Z" fill="#fff" opacity=".55"/>'),
  coin: svg('<circle cx="12" cy="12" r="9.5" fill="#FFC83D"/><circle cx="12" cy="12" r="9.5" fill="none" stroke="#E0A800" stroke-width="2"/><circle cx="12" cy="12" r="5.6" fill="none" stroke="#E0A800" stroke-width="1.8"/><path d="M8.6 7.4a5.8 5.8 0 0 1 4.6-1.8" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>'),
  heart: svg('<path d="M12 20.5s-8-4.9-8-11a4.6 4.6 0 0 1 8-3.1 4.6 4.6 0 0 1 8 3.1c0 6.1-8 11-8 11Z" fill="currentColor"/><path d="M7.4 7.2a2.6 2.6 0 0 1 2.4-.9" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>'),
  heartInfinite: svg('<path d="M12 20.5s-8-4.9-8-11a4.6 4.6 0 0 1 8-3.1 4.6 4.6 0 0 1 8 3.1c0 6.1-8 11-8 11Z" fill="currentColor"/><path d="M9.2 11.4c-1.6-1.5-3.3.6-1.7 1.8 1 .7 2-.3 2.9-1.1l1.2-1c.9-.8 1.9-1.8 2.9-1.1 1.6 1.2-.1 3.3-1.7 1.8" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>'),
  bolt: svg('<path d="M13.5 2 5 13.4h6L9.8 22 19 10.2h-6.1L13.5 2Z" fill="currentColor"/>'),
  snow: svg('<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="m9.3 3.6 2.7 2.2 2.7-2.2M9.3 20.4l2.7-2.2 2.7 2.2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  target: svg('<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="4.6" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>'),
  clock: svg('<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 7v5.2l3.2 2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>'),
  star: svg('<path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9L12 2.8Z" fill="currentColor"/>'),
  check: svg('<path d="m5 12.5 4.3 4.3L19 7" stroke="currentColor" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2.6" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" stroke-width="2.6" fill="none"/>'),
  speaker: svg('<path d="M4 9.5h3.6L12.4 5v14l-4.8-4.5H4z" fill="currentColor"/><path d="M15.4 8.8a4.4 4.4 0 0 1 0 6.4M17.9 6.3a8 8 0 0 1 0 11.4" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>'),
  turtle: svg('<ellipse cx="11" cy="13" rx="7" ry="5" fill="currentColor"/><path d="M6.6 11.2h8.8M8.2 9l1.3 4.1M13.8 9l-1.3 4.1" stroke="#fff" stroke-width="1.2" opacity=".6"/><circle cx="20" cy="12.2" r="2.4" fill="currentColor"/><path d="M6.4 17.4 5.6 19.6M15.6 17.4l.8 2.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'),
  book: svg('<path d="M3 5.5C5.5 4.2 8.6 4.3 11 6v13.5c-2.4-1.6-5.5-1.7-8-.4V5.5Z" fill="currentColor"/><path d="M21 5.5c-2.5-1.3-5.6-1.2-8 .5v13.5c2.4-1.6 5.5-1.7 8-.4V5.5Z" fill="currentColor" opacity=".7"/>'),
  dumbbell: svg('<rect x="1.8" y="9" width="3" height="6" rx="1.2" fill="currentColor"/><rect x="4.6" y="6.5" width="3.4" height="11" rx="1.4" fill="currentColor"/><rect x="16" y="6.5" width="3.4" height="11" rx="1.4" fill="currentColor"/><rect x="19.2" y="9" width="3" height="6" rx="1.2" fill="currentColor"/><rect x="8" y="10.6" width="8" height="2.8" rx="1" fill="currentColor"/>'),
  trophy: svg('<path d="M7 3.5h10v5.2a5 5 0 0 1-10 0V3.5Z" fill="currentColor"/><path d="M7 5.2H4.2v1.6A3.6 3.6 0 0 0 7.6 10.4M17 5.2h2.8v1.6a3.6 3.6 0 0 1-3.4 3.6" stroke="currentColor" stroke-width="2" fill="none"/><path d="M10.3 13.4h3.4v3.4h-3.4z" fill="currentColor"/><rect x="7.4" y="16.8" width="9.2" height="3.6" rx="1.2" fill="currentColor"/>'),
  chest: svg('<path d="M3.5 10.5h17v8.2a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8v-8.2Z" fill="currentColor"/><path d="M3.5 10.5V8.3A4.3 4.3 0 0 1 7.8 4h8.4a4.3 4.3 0 0 1 4.3 4.3v2.2Z" fill="currentColor" opacity=".75"/><rect x="10" y="9" width="4" height="4.6" rx="1" fill="#fff" opacity=".9"/>'),
  quest: svg('<path d="M5 3.5h11.5L15 7.8l1.5 4.2H5Z" fill="currentColor"/><path d="M5 3v18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  shop: svg('<path d="M4 9h16l-1.2 10.4a1.8 1.8 0 0 1-1.8 1.6H7a1.8 1.8 0 0 1-1.8-1.6L4 9Z" fill="currentColor"/><path d="M8.5 9V7.5a3.5 3.5 0 0 1 7 0V9" stroke="currentColor" stroke-width="2.2" fill="none"/>'),
  user: svg('<circle cx="12" cy="8.2" r="4.2" fill="currentColor"/><path d="M4 20.5a8 8 0 0 1 16 0Z" fill="currentColor"/>'),
  home: svg('<path d="M3.5 11 12 3.8 20.5 11v8.4a1.6 1.6 0 0 1-1.6 1.6H15v-6h-6v6H5.1a1.6 1.6 0 0 1-1.6-1.6V11Z" fill="currentColor"/>'),
  sound: svg('<path d="M4 9.5h3.6L12.4 5v14l-4.8-4.5H4z" fill="currentColor"/><path d="M15.4 8.8a4.4 4.4 0 0 1 0 6.4" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>'),
  external: svg('<path d="M14 4h6v6M20 4l-9 9" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>'),
  back: svg('<path d="M15 5 8 12l7 7" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
};

/** Ícones coloridos para a navegação. */
export const navIcons = {
  home: svg('<path d="M4 15.5 16 4l12 11.5V27a2 2 0 0 1-2 2h-6.5v-7.5h-7V29H6a2 2 0 0 1-2-2V15.5Z" fill="#FF9F1C"/><path d="M2.5 15.6 16 3l13.5 12.6" stroke="#E07F00" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="12.5" y="21.5" width="7" height="7.5" rx="1" fill="#C98B4F"/>', '0 0 32 32'),
  learn: svg('<path d="M3 7.5c4.2-2.3 8.6-2.1 12.2.6v19c-3.6-2.7-8-2.9-12.2-.6Z" fill="#E5E145"/><path d="M29 7.5c-4.2-2.3-8.6-2.1-12.2.6v19c3.6-2.7 8-2.9 12.2-.6Z" fill="#B3B036"/><path d="M6 12.5c2.4-.9 4.8-.8 6.8.3M6 16.5c2.4-.9 4.8-.8 6.8.3" stroke="#15161B" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>', '0 0 32 32'),
  practice: svg('<rect x="2" y="12" width="4" height="8" rx="1.6" fill="#3BA7F5"/><rect x="5.5" y="8" width="5" height="16" rx="2" fill="#1E86D1"/><rect x="21.5" y="8" width="5" height="16" rx="2" fill="#1E86D1"/><rect x="26" y="12" width="4" height="8" rx="1.6" fill="#3BA7F5"/><rect x="10.5" y="14" width="11" height="4" rx="1.4" fill="#ABB8C3"/>', '0 0 32 32'),
  quests: svg('<path d="M6 4h17l-3 6 3 6H6Z" fill="#FF5A5F"/><path d="M6 3v26" stroke="#A06A35" stroke-width="3.4" stroke-linecap="round"/><circle cx="14" cy="10" r="3" fill="#fff" opacity=".85"/>', '0 0 32 32'),
  shop: svg('<path d="M4 12h24l-2 15a2.4 2.4 0 0 1-2.4 2H8.4A2.4 2.4 0 0 1 6 27L4 12Z" fill="#9B6BDB"/><path d="M10.5 12V9.5a5.5 5.5 0 0 1 11 0V12" stroke="#7A4DB8" stroke-width="3" fill="none"/><circle cx="16" cy="20" r="3.4" fill="#FFC83D"/>', '0 0 32 32'),
  e4t: svg('<rect x="3" y="6" width="26" height="17" rx="2.6" fill="#2D2D37" stroke="#E5E145" stroke-width="2.2"/><path d="M1 25.5h30l-1.6 2.6a1.6 1.6 0 0 1-1.4.9H4a1.6 1.6 0 0 1-1.4-.9Z" fill="#E5E145"/><path d="m11.5 11-3.6 3.5 3.6 3.5M20.5 11l3.6 3.5-3.6 3.5M17.4 10l-2.8 9" stroke="#E5E145" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>', '0 0 32 32'),
  profile: svg('<circle cx="16" cy="16" r="14" fill="#E5E145"/><circle cx="16" cy="13" r="5" fill="#15161B"/><path d="M7.5 25.5a9.5 9.5 0 0 1 17 0" fill="#15161B"/>', '0 0 32 32'),
};

export const chestBig = `<svg class="chest-svg" viewBox="0 0 120 120" aria-hidden="true">
  <ellipse cx="60" cy="108" rx="40" ry="6" fill="rgba(60,47,37,.15)"/>
  <rect x="18" y="52" width="84" height="52" rx="10" fill="#C98B4F"/>
  <rect x="18" y="52" width="84" height="12" fill="#A06A35"/>
  <path d="M18 52V42a22 22 0 0 1 22-22h40a22 22 0 0 1 22 22v10Z" fill="#E0A562"/>
  <rect x="30" y="20" width="10" height="84" fill="#FFC83D"/><rect x="80" y="20" width="10" height="84" fill="#FFC83D"/>
  <rect x="50" y="46" width="20" height="24" rx="5" fill="#FFC83D" stroke="#E0A800" stroke-width="3"/>
  <circle cx="60" cy="56" r="3.4" fill="#A06A35"/>
  <g fill="#FFE27A"><path d="M14 18l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M104 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>
</svg>`;
