// Alle Daten liegen nur auf dem Handy (localStorage).
const KEY = 'zielbedeuten.v1';

const empty = () => ({ goals: [], events: [], notes: [], ui: { tab: 'ziele', horizon: 'tag', calMode: 'monat', name: '' } });

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const d = JSON.parse(raw);
    const e = empty();
    return { goals: d.goals || [], events: d.events || [], notes: d.notes || [], ui: { ...e.ui, ...(d.ui || {}) } };
  } catch { return empty(); }
}

export const db = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* Speicher voll */ }
}

export function replaceAll(data) {
  const e = empty();
  db.goals = Array.isArray(data.goals) ? data.goals : [];
  db.events = Array.isArray(data.events) ? data.events : [];
  db.notes = Array.isArray(data.notes) ? data.notes : [];
  db.ui = { ...e.ui, ...(data.ui || {}) };
  save();
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- Datum ----------
export const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const todayIso = () => iso(new Date());
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const WD_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const WD_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const fmtShort = s => { const d = parse(s); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
export const fmtLong = s => { const d = parse(s); return `${WD_LONG[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}`; };
export const daysUntil = s => Math.round((parse(s) - parse(todayIso())) / 864e5);
export const num = n => Number(n || 0).toLocaleString('de-DE', { maximumFractionDigits: 2 });

// ---------- Zeiträume für Ziele ----------
export const HORIZONS = [
  ['tag', 'Heute', 'Tagesziel'],
  ['woche', 'Woche', 'Wochenziel'],
  ['monat', 'Monat', 'Monatsziel'],
  ['leben', 'Leben', 'Lebensziel'],
];
export function deadlineFor(h, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  if (h === 'tag') return iso(d);
  if (h === 'woche') { d.setDate(d.getDate() + (7 - ((d.getDay() + 6) % 7) - 1)); return iso(d); }
  if (h === 'monat') return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  return null;
}
