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

// Zielwerte aller Farb-Variablen für ein Design
function themeVars(th) {
  const a = ACCENTS[th.accent] || ACCENTS.rosa;
  const b = BACKGROUNDS[th.bg] || BACKGROUNDS.pflaume;
  const v = {
    'accent': a.c, 'accent-light': a.light, 'accent-deep': a.deep, 'on-accent': a.on,
    'accent-soft': rgba(a.c, .14), 'accent-line': rgba(a.c, .85), 'accent-glow': rgba(a.deep, .35),
    'bar-bg': rgba(b.v[0], .88),
  };
  KEYS.forEach((k, i) => { v[k] = b.v[i]; });
  return v;
}

// ---------- Weicher Farbübergang ----------
// Farben werden über den Farbkreis (Farbton, Sättigung, Helligkeit) gemischt,
// so wandert z. B. Rosa über Lila zu Blau, statt sofort umzuspringen.
const FADE_MS = 1800;
let shown = null;   // aktuell sichtbare Werte [r,g,b,a] je Variable
let fadeId = 0;

function toRgba(c) {
  if (c[0] === '#') { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255, 1]; }
  const m = c.match(/[\d.]+/g).map(Number);
  return [m[0], m[1], m[2], m[3] ?? 1];
}
function toHsl([r, g, b, a]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return [h, s, l, a];
}
function mix(from, to, k) {
  const A = toHsl(from), B = toHsl(to);
  // Fast graue Töne haben keinen echten Farbton – dann den der anderen Farbe nehmen
  if (A[1] < 0.06) A[0] = B[0];
  if (B[1] < 0.06) B[0] = A[0];
  let dh = B[0] - A[0];
  if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const h = (A[0] + dh * k + 360) % 360, sat = A[1] + (B[1] - A[1]) * k, l = A[2] + (B[2] - A[2]) * k, a = A[3] + (B[3] - A[3]) * k;
  return `hsla(${h.toFixed(1)}, ${(sat * 100).toFixed(1)}%, ${(l * 100).toFixed(1)}%, ${a.toFixed(3)})`;
}
const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

export function applyTheme(t = {}, { animate = false } = {}) {
  const th = { ...DEFAULT_THEME, ...t };
  const target = themeVars(th);
  const s = document.documentElement.style;
  const meta = document.querySelector('meta[name=theme-color]');
  const id = ++fadeId;
  const set = vals => Object.entries(vals).forEach(([k, c]) => s.setProperty('--' + k, c));

  if (!animate || !shown || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    set(target);
    meta?.setAttribute('content', target.bg);
  } else {
    const from = { ...shown };
    const t0 = performance.now();
    const step = now => {
      if (id !== fadeId) return; // neuer Wechsel hat übernommen
      const k = Math.min(1, (now - t0) / FADE_MS);
      const e = ease(k);
      const vals = {};
      for (const key in target) vals[key] = k >= 1 ? target[key] : mix(from[key], toRgba(target[key]), e);
      set(vals);
      Object.assign(shown, Object.fromEntries(Object.entries(vals).map(([key, c]) => [key, toRgba(c.startsWith('hsla') ? hslaToRgba(c) : c)])));
      if (k < 1) requestAnimationFrame(step);
      else meta?.setAttribute('content', target.bg);
    };
    requestAnimationFrame(step);
  }
  if (!animate || !shown) shown = Object.fromEntries(Object.entries(target).map(([k, c]) => [k, toRgba(c)]));
  setIcon(th.icon);
  document.documentElement.classList.add('themed');
}

function hslaToRgba(c) {
  const [h, sp, lp, a] = c.match(/[\d.]+/g).map(Number);
  const S = sp / 100, L = lp / 100, C = (1 - Math.abs(2 * L - 1)) * S, X = C * (1 - Math.abs((h / 60) % 2 - 1)), m = L - C / 2;
  const [r, g, b] = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X];
  return `rgba(${Math.round((r + m) * 255)}, ${Math.round((g + m) * 255)}, ${Math.round((b + m) * 255)}, ${a})`;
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
