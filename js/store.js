// Alle Daten liegen nur auf dem Handy (localStorage).
import { lang, months, wdLong } from './i18n.js';
const KEY = 'zielbedeuten.v1';

const empty = () => ({ goals: [], events: [], notes: [], log: [], ui: { tab: 'ziele', horizon: 'tag', calMode: 'monat', name: '' } });

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const d = JSON.parse(raw);
    const e = empty();
    return { goals: d.goals || [], events: d.events || [], notes: d.notes || [], log: d.log || [], ui: { ...e.ui, ...(d.ui || {}) } };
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
  db.log = Array.isArray(data.log) ? data.log : [];
  db.ui = { ...e.ui, ...(data.ui || {}) };
  save();
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- Datum ----------
export const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const todayIso = () => iso(new Date());
export { months, wdShort, wdLong } from './i18n.js';
export const fmtShort = s => { const d = parse(s); return lang === 'en' ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
export const fmtLong = s => { const d = parse(s); return lang === 'en' ? `${wdLong()[d.getDay()]}, ${d.getDate()} ${months()[d.getMonth()]}` : `${wdLong()[d.getDay()]}, ${d.getDate()}. ${months()[d.getMonth()]}`; };
export const daysUntil = s => Math.round((parse(s) - parse(todayIso())) / 864e5);
export const num = n => Number(n || 0).toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE', { maximumFractionDigits: 2 });

// ---------- Zeiträume für Ziele ----------
export const HORIZONS = [
  ['tag', 'Heute', 'Tagesziel'],
  ['woche', 'Woche', 'Wochenziel'],
  ['monat', 'Monat', 'Monatsziel'],
  ['jahr', 'Jahr', 'Jahresziel'],
  ['leben', 'Leben', 'Lebensziel'],
];
export function deadlineFor(h, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  if (h === 'tag') return iso(d);
  if (h === 'woche') { d.setDate(d.getDate() + (7 - ((d.getDay() + 6) % 7) - 1)); return iso(d); }
  if (h === 'monat') return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  if (h === 'jahr') return iso(new Date(d.getFullYear(), 11, 31));
  return null;
}
