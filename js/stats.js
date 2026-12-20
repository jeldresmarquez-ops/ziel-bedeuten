// Serie & Statistik. Jedes erreichte Ziel wird mit Datum festgehalten (db.log),
// auch wenn ein wiederkehrendes Ziel am nächsten Tag wieder offen ist.
import { db, save, todayIso, iso, parse, months, wdShort, wdLong, HORIZONS } from './store.js';
import { t } from './i18n.js';
import { ICON, openSheet } from './ui.js';

export function logDone(g, done, prevDoneAt) {
  if (prevDoneAt) db.log = db.log.filter(e => !(e.id === g.id && e.d === prevDoneAt));
  if (done) db.log.push({ d: todayIso(), id: g.id, h: g.horizon || 'leben' });
}

// Einmalig: bisher erledigte Ziele ins Protokoll übernehmen
export function migrateLog() {
  if (db.ui.logInit) return;
  db.goals.forEach(g => {
    if (g.done && g.doneAt && !db.log.some(e => e.id === g.id && e.d === g.doneAt)) db.log.push({ d: g.doneAt, id: g.id, h: g.horizon || 'leben' });
  });
  db.ui.logInit = true;
  save();
}

const prevDay = s => { const x = parse(s); x.setDate(x.getDate() - 1); return iso(x); };
const daySet = () => new Set(db.log.map(e => e.d));

// Tage in Folge, an denen mindestens ein Ziel erreicht wurde (heute zählt, sobald eins geschafft ist)
export function streak() {
  const days = daySet();
  let d = todayIso();
  if (!days.has(d)) d = prevDay(d);
  let n = 0;
  while (days.has(d)) { n++; d = prevDay(d); }
  return n;
}

export function bestStreak() {
  let best = 0, run = 0, last = null;
  for (const d of [...daySet()].sort()) {
    run = last && prevDay(d) === last ? run + 1 : 1;
    best = Math.max(best, run); last = d;
  }
  return best;
}

let view = null;
export function openStats(onDone) {
  const now = new Date();
  view = { y: now.getFullYear(), m: now.getMonth() };
  const { sheet, close } = openSheet(`<div id="stats"></div>`, { onClose: onDone });
  const root = sheet.querySelector('#stats');
  const draw = () => {
    const { y, m } = view;
    const prefix = `${y}-${String(m + 1).padStart(2, '0')}`;
    const entries = db.log.filter(e => e.d.startsWith(prefix));
    const perDay = {};
    entries.forEach(e => { perDay[e.d] = (perDay[e.d] || 0) + 1; });
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;
    const today = todayIso();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<span class="blank"></span>');
    for (let d = 1; d <= daysInMonth; d++) {
      const s = `${prefix}-${String(d).padStart(2, '0')}`;
      const n = perDay[s] || 0;
      const op = n ? Math.min(1, .3 + n * .22) : 0;
      cells.push(`<span class="${s === today ? 'today' : ''} ${n ? 'has' : ''}">${n ? `<i style="opacity:${op}"></i>` : ''}<em>${d}</em></span>`);
    }
    const byH = HORIZONS.map(([k, , long]) => [k, long, entries.filter(e => e.h === k).length]);
    const maxH = Math.max(1, ...byH.map(x => x[2]));
    const wdCount = [0, 0, 0, 0, 0, 0, 0];
    entries.forEach(e => { wdCount[parse(e.d).getDay()]++; });
    const bestWd = entries.length ? wdCount.indexOf(Math.max(...wdCount)) : -1;
    const isNow = y === now.getFullYear() && m === now.getMonth();

    root.innerHTML = `
      <div class="sheet-h"><h3>${t('Statistik')}</h3><button class="icon-btn" data-close aria-label="${t('Schließen')}">${ICON.close}</button></div>
      <div class="stat-tiles">
        <div class="stat hot"><span>${ICON.flame}</span><b>${streak()}</b><small>${t('Tage in Folge')}</small></div>
        <div class="stat"><b>${bestStreak()}</b><small>${t('Beste Serie')}</small></div>
        <div class="stat"><b>${entries.length}</b><small>${t('Erreicht im Monat')}</small></div>
      </div>
      <div class="cal-head" style="padding:4px 2px 10px">
        <h3>${months()[m]} ${y}</h3>
        <div class="cal-nav">
          <button data-prev aria-label="${t('Vorheriger Monat')}">${ICON.left}</button>
          <button data-next aria-label="${t('Nächster Monat')}" ${isNow ? 'disabled style="opacity:.35"' : ''}>${ICON.right}</button>
        </div>
      </div>
      <div class="heat-wd">${wdShort().map(w => `<span>${w}</span>`).join('')}</div>
      <div class="heat-grid">${cells.join('')}</div>
      <div class="hint" style="margin-bottom:18px">${t('{a} von {b} Tagen mit mindestens einem erreichten Ziel.', { a: Object.keys(perDay).length, b: daysInMonth })}</div>
      <div class="field"><label>${t('Nach Zeitraum')}</label>
        ${byH.map(([k, long, n]) => `<div class="hrow"><span>${t(long)}</span><div class="bar"><i style="width:${n / maxH * 100}%"></i></div><b>${n}</b></div>`).join('')}
      </div>
      ${bestWd >= 0 ? `<div class="card settings-item" style="cursor:default;margin:0"><span class="si">${ICON.chart}</span><div><b>${t('Dein stärkster Tag')}</b><small>${wdLong()[bestWd]}</small></div></div>` : `<div class="hint">${t('Noch keine erreichten Ziele in diesem Monat.')}</div>`}`;
    root.querySelector('[data-close]').onclick = () => close();
    root.querySelector('[data-prev]').onclick = () => { const d = new Date(y, m - 1, 1); view = { y: d.getFullYear(), m: d.getMonth() }; draw(); };
    root.querySelector('[data-next]').onclick = () => { if (isNow) return; const d = new Date(y, m + 1, 1); view = { y: d.getFullYear(), m: d.getMonth() }; draw(); };
  };
  draw();
}
