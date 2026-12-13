// Farbthemen: Knopf-/Akzentfarbe, Hintergrund-Design und Icon-Farbe. Wirken sofort.
// Bis applyTheme lief, ist die Seite unsichtbar (html:not(.themed)), damit nichts aufblitzt.

export const ACCENTS = {
  rosa:   { name: 'Rosa',   c: '#ff8fab', light: '#ffa3bb', deep: '#ff7aa0', on: '#2a1020' },
  lila:   { name: 'Lila',   c: '#b794f6', light: '#c9aefa', deep: '#a27cf0', on: '#1d1230' },
  blau:   { name: 'Blau',   c: '#6fa8ff', light: '#8dbaff', deep: '#5a92f5', on: '#0d1a33' },
  tuerkis:{ name: 'Türkis', c: '#4fd1c5', light: '#74ddd3', deep: '#36bfb2', on: '#07211f' },
  gruen:  { name: 'Grün',   c: '#68d391', light: '#86dea7', deep: '#4fc27b', on: '#0b2416' },
  gold:   { name: 'Gold',   c: '#f6c95d', light: '#f9d784', deep: '#f0b93a', on: '#2a1e05' },
  orange: { name: 'Orange', c: '#fba65d', light: '#fcb97f', deep: '#f78f3c', on: '#2b1606' },
  rot:    { name: 'Rot',    c: '#ff6b6b', light: '#ff8a8a', deep: '#f45252', on: '#2b0b0b' },
};

// bg, card, cardLine, well, wellLine, heroA, heroB, heroLine, sheet, sheetLine, muted, dim, out
const B = (name, ...v) => ({ name, v });
export const BACKGROUNDS = {
  pflaume:     B('Pflaume',     '#1a1220', '#241a2d', '#31253b', '#130d18', '#2c2133', '#3a1f43', '#221827', '#3a2a44', '#211829', '#34283e', '#c3b5ca', '#8e7f96', '#5d4f65'),
  mitternacht: B('Mitternacht', '#0f1420', '#18202f', '#243045', '#0a0e17', '#1f2a3c', '#1d2b4a', '#151d2c', '#2a3a58', '#161e2d', '#2a3850', '#b4bfd3', '#7d8aa3', '#4b5670'),
  schwarz:     B('Schwarz',     '#000000', '#121214', '#222226', '#0a0a0b', '#1c1c20', '#1e1e24', '#121214', '#2a2a30', '#141416', '#2a2a2f', '#bdbdc4', '#85858e', '#4d4d55'),
  wald:        B('Wald',        '#0f1a16', '#172620', '#22362e', '#0a1310', '#1d2e27', '#1c3b30', '#14231d', '#2a4a3e', '#15241e', '#28403a', '#b3c9bf', '#7c958a', '#4a6158'),
  mokka:       B('Mokka',       '#1c1512', '#271e1a', '#372b25', '#140f0d', '#2f2520', '#3e2a20', '#231a16', '#4a3429', '#241b17', '#3b2d26', '#cdbfb6', '#978579', '#5e5048'),
};
const KEYS = ['bg', 'card', 'card-line', 'well', 'well-line', 'hero-a', 'hero-b', 'hero-line', 'sheet', 'sheet-line', 'muted', 'dim', 'out'];

export const DEFAULT_THEME = { accent: 'rosa', bg: 'pflaume', icon: 'rosa' };

const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`; };

export function applyTheme(t = {}) {
  const th = { ...DEFAULT_THEME, ...t };
  const a = ACCENTS[th.accent] || ACCENTS.rosa;
  const b = BACKGROUNDS[th.bg] || BACKGROUNDS.pflaume;
  const s = document.documentElement.style;
  s.setProperty('--accent', a.c);
  s.setProperty('--accent-light', a.light);
  s.setProperty('--accent-deep', a.deep);
  s.setProperty('--on-accent', a.on);
  s.setProperty('--accent-soft', rgba(a.c, .14));
  s.setProperty('--accent-line', rgba(a.c, .85));
  s.setProperty('--accent-glow', rgba(a.deep, .35));
  KEYS.forEach((k, i) => s.setProperty('--' + k, b.v[i]));
  const bgHex = b.v[0];
  s.setProperty('--bar-bg', rgba(bgHex, .88));
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', bgHex);
  setIcon(th.icon);
  document.documentElement.classList.add('themed');
}

export function iconSrc(key, size = 192) { return `icons/farben/${ACCENTS[key] ? key : 'rosa'}-${size}.png`; }

// Icon in der App sofort tauschen. Für neue Installationen auch das Home-Bildschirm-Icon vormerken.
function setIcon(key) {
  document.querySelectorAll('img[data-app-icon]').forEach(img => { img.src = iconSrc(key, img.dataset.appIcon || 192); });
  document.querySelector('link[rel=apple-touch-icon]')?.setAttribute('href', iconSrc(key, 180));
  document.querySelector('link[rel=icon]')?.setAttribute('href', iconSrc(key, 192));
  try {
    const base = location.origin + location.pathname;
    const m = {
      id: './', name: 'Ziel bedeuten', short_name: 'Ziel bedeuten', lang: 'de', display: 'standalone', orientation: 'portrait',
      start_url: base, scope: base, background_color: '#1a1220', theme_color: '#1a1220',
      icons: [192, 512].map(sz => ({ src: new URL(iconSrc(key, sz), base).href, sizes: `${sz}x${sz}`, type: 'image/png' })),
    };
    if (key !== 'rosa') document.querySelector('link[rel=manifest]')?.setAttribute('href', URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/manifest+json' })));
  } catch { /* egal */ }
}
