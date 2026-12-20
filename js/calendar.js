import { db, save, uid, iso, parse, todayIso, months, wdShort, wdLong, fmtLong, pad } from './store.js';
import { t, lang, quote } from './i18n.js';
import { esc, ICON, COLORS, openSheet, toast, confirmSheet } from './ui.js';
import { editGoal } from './goals.js';

let sel = todayIso();
let view = (() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; })();
let weekStart = mondayOf(new Date());

function mondayOf(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
function kw(d) { // ISO-Kalenderwoche
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 864e5 + 1) / 7);
}

// Termine + Ziel-Fristen eines Tages
function itemsOn(date) {
  const evs = db.events.filter(e => e.date === date).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  const goals = db.goals.filter(g => g.deadline === date && !g.done && g.horizon !== 'tag');
  return { evs, goals };
}

export function newEvent(onDone) { editEvent(null, onDone, sel); }

export function renderCalendar(el) {
  const mode = db.ui.calMode;
  el.innerHTML = `
    <header class="head">
      <div><h1>${t('Kalender')}</h1><p>${t('Deine wichtigen Termine im Blick')}</p></div>
    </header>
    <div class="seg" style="margin-bottom:16px">
      <button class="${mode === 'monat' ? 'on' : ''}" data-mode="monat">${t('Monat')}</button>
      <button class="${mode === 'woche' ? 'on' : ''}" data-mode="woche">${t('Wochenplan')}</button>
    </div>
    <div id="cal-body"></div>`;
  el.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
    db.ui.calMode = b.dataset.mode;
    if (b.dataset.mode === 'woche') weekStart = mondayOf(parse(sel));
    else { const d = parse(sel); view = { y: d.getFullYear(), m: d.getMonth() }; }
    save(); renderCalendar(el);
  });
  const body = el.querySelector('#cal-body');
  const rerender = () => renderCalendar(el);
  mode === 'woche' ? renderWeek(body, rerender) : renderMonth(body, rerender);
}

function renderMonth(el, rerender) {
  const first = new Date(view.y, view.m, 1);
  const start = mondayOf(first);
  const today = todayIso();
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    if (i >= 35 && d.getMonth() !== view.m) break;
    const s = iso(d);
    const { evs, goals } = itemsOn(s);
    const dots = [...goals.map(() => 'var(--accent)'), ...evs.map(e => e.color)].slice(0, 3);
    cells.push(`<button class="day ${d.getMonth() !== view.m ? 'out' : ''} ${s === today ? 'today' : ''} ${s === sel ? 'sel' : ''}" data-day="${s}">
      <span class="n">${d.getDate()}</span><span class="dots">${dots.map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`);
  }
  const { evs, goals } = itemsOn(sel);
  el.innerHTML = `
    <section class="card cal">
      <div class="cal-head">
        <h3>${months()[view.m]} ${view.y}</h3>
        <div class="cal-nav">
          <button class="today-btn" data-today>${t('Heute')}</button>
          <button data-prev aria-label="${t('Vorheriger Monat')}">${ICON.left}</button>
          <button data-next aria-label="${t('Nächster Monat')}">${ICON.right}</button>
        </div>
      </div>
      <div class="wd">${wdShort().map(w => `<span>${w}</span>`).join('')}</div>
      <div class="grid">${cells.join('')}</div>
    </section>
    <div class="dayhead"><h2>${sel === today ? t('Heute') + ' · ' : ''}${fmtLong(sel)}</h2>
      <button class="wday-add" data-add aria-label="${t('Termin hinzufügen')}">${ICON.plus}</button></div>
    <div class="list">
      ${goals.map(g => `<button class="card ev" data-goal="${g.id}"><span class="stripe" style="background:var(--accent)"></span>
        <div class="body"><div class="title">${esc(g.title)}</div><div class="meta">${t('Ziel fällig')}</div></div></button>`).join('')}
      ${evs.map(e => `<button class="card ev" data-ev="${e.id}"><span class="stripe" style="background:${e.color}"></span>
        <div class="body"><div class="title">${esc(e.title)}</div><div class="meta">${e.time ? t('{t} Uhr', { t: e.time }) : t('Ganztägig')}${e.note ? ' · ' + esc(e.note.split('\n')[0]) : ''}</div></div></button>`).join('')}
      ${!goals.length && !evs.length ? `<div class="card empty" style="padding:24px">${t('Keine Termine an diesem Tag.')}</div>` : ''}
    </div>`;

  // Wischen links/rechts für den Monat
  const cal = el.querySelector('.cal');
  let sx = null;
  cal.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  cal.addEventListener('touchend', e => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 60) shiftMonth(dx < 0 ? 1 : -1, rerender);
  });

  el.querySelector('[data-prev]').onclick = () => shiftMonth(-1, rerender);
  el.querySelector('[data-next]').onclick = () => shiftMonth(1, rerender);
  el.querySelector('[data-today]').onclick = () => { const d = new Date(); view = { y: d.getFullYear(), m: d.getMonth() }; sel = todayIso(); rerender(); };
  el.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {
    sel = b.dataset.day;
    const d = parse(sel);
    if (d.getMonth() !== view.m) view = { y: d.getFullYear(), m: d.getMonth() };
    rerender();
  });
  bindItems(el, rerender);
}

function shiftMonth(n, rerender) {
  const d = new Date(view.y, view.m + n, 1);
  view = { y: d.getFullYear(), m: d.getMonth() };
  // Auswahl mitnehmen: gleicher Tag im neuen Monat (oder heute, wenn es der aktuelle Monat ist)
  const now = new Date();
  if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) sel = todayIso();
  else sel = iso(d);
  rerender();
}

function renderWeek(el, rerender) {
  const end = addDays(weekStart, 6);
  const today = todayIso();
  const M = months(), dot = lang === 'en' ? '' : '.';
  const range = weekStart.getMonth() === end.getMonth()
    ? `${weekStart.getDate()}${dot}–${end.getDate()}${dot} ${M[end.getMonth()]}`
    : `${weekStart.getDate()}${dot} ${M[weekStart.getMonth()].slice(0, 3)} – ${end.getDate()}${dot} ${M[end.getMonth()].slice(0, 3)}`;
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  el.innerHTML = `
    <section class="card cal" style="padding-bottom:16px">
      <div class="cal-head" style="padding-bottom:0">
        <h3>${t('KW {n}', { n: kw(weekStart) })}<small style="display:block;color:var(--muted);font-weight:500;font-size:13px;margin-top:2px">${range}</small></h3>
        <div class="cal-nav">
          <button class="today-btn" data-today>${t('Heute')}</button>
          <button data-prev aria-label="${t('Vorherige Woche')}">${ICON.left}</button>
          <button data-next aria-label="${t('Nächste Woche')}">${ICON.right}</button>
        </div>
      </div>
    </section>
    <div class="week" style="margin-top:12px">
      ${days.map(d => {
        const s = iso(d);
        const { evs, goals } = itemsOn(s);
        return `<div class="card wday ${s === today ? 'is-today' : ''}">
          <div class="wday-h"><b>${wdLong()[d.getDay()]}<small>${lang === 'en' ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}` : `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`}${s === today ? ' · ' + t('Heute') : ''}</small></b>
            <button class="wday-add" data-add-day="${s}" aria-label="${t('Termin hinzufügen')}">${ICON.plus}</button></div>
          <div class="wday-list">${goals.map(g => `<button class="pill" data-goal="${g.id}"><i style="background:var(--accent)"></i><span>${esc(g.title)}</span><small>${t('Ziel')}</small></button>`).join('')}${evs.map(e => `<button class="pill" data-ev="${e.id}"><i style="background:${e.color}"></i><span>${esc(e.title)}</span><small>${e.time || ''}</small></button>`).join('')}</div>
        </div>`;
      }).join('')}
    </div>`;
  el.querySelector('[data-prev]').onclick = () => { weekStart = addDays(weekStart, -7); sel = iso(weekStart); rerender(); };
  el.querySelector('[data-next]').onclick = () => { weekStart = addDays(weekStart, 7); sel = iso(weekStart); rerender(); };
  el.querySelector('[data-today]').onclick = () => { weekStart = mondayOf(new Date()); sel = todayIso(); rerender(); };
  el.querySelectorAll('[data-add-day]').forEach(b => b.onclick = () => { sel = b.dataset.addDay; editEvent(null, rerender, sel); });
  bindItems(el, rerender);
}

function bindItems(el, rerender) {
  el.querySelector('[data-add]')?.addEventListener('click', () => editEvent(null, rerender, sel));
  el.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => editEvent(db.events.find(e => e.id === b.dataset.ev), rerender));
  el.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => editGoal(db.goals.find(g => g.id === b.dataset.goal), rerender));
}

function editEvent(ev, onDone, date) {
  const isNew = !ev;
  const d = ev ? { ...ev } : { id: uid(), title: '', date: date || todayIso(), time: '', color: COLORS[0][0], note: '' };
  const { sheet, close } = openSheet(`
    <div class="sheet-h"><h3>${isNew ? t('Neuer Termin') : t('Termin bearbeiten')}</h3><button class="icon-btn" data-close aria-label="${t('Schließen')}">${ICON.close}</button></div>
    <div class="field"><label>${t('Was steht an?')}</label><input class="inp" id="e-title" maxlength="80" placeholder="${t('z. B. Arzttermin')}" value="${esc(d.title)}"></div>
    <div class="field row">
      <div><label>${t('Datum')}</label><input class="inp" id="e-date" type="date" value="${d.date}"></div>
      <div><label>${t('Uhrzeit (freiwillig)')}</label><input class="inp" id="e-time" type="time" value="${d.time}"></div>
    </div>
    <div class="field"><label>${t('Farbe')}</label><div class="colors">${COLORS.map(([c, n]) => `<button style="background:${c}" class="${c === d.color ? 'on' : ''}" data-color="${c}" aria-label="${t(n)}"></button>`).join('')}</div></div>
    <div class="field"><label>${t('Notiz (freiwillig)')}</label><textarea class="inp" id="e-note" maxlength="300" placeholder="${t('Ort, Details …')}">${esc(d.note)}</textarea></div>
    <div class="btns">
      <button class="btn" data-save>${isNew ? t('Termin speichern') : t('Änderungen speichern')}</button>
      <button class="btn ghost with-icon" data-ics>${ICON.calAdd}<span>${t('In Handy-Kalender übernehmen')}</span></button>
      ${!isNew ? `<button class="btn danger" data-delete>${t('Termin löschen')}</button>` : ''}
    </div>
    <div class="hint" style="text-align:center">${t('Dein Handy erinnert dich dann – 30 Minuten vorher, bei ganztägigen Terminen um 9 Uhr.')}
    </div>`, { onClose: onDone });
  sheet.querySelectorAll('[data-color]').forEach(b => b.onclick = () => {
    d.color = b.dataset.color;
    sheet.querySelectorAll('[data-color]').forEach(x => x.classList.toggle('on', x === b));
  });
  sheet.querySelector('[data-ics]').onclick = () => {
    const title = sheet.querySelector('#e-title').value.trim();
    if (!title) { toast(t('Bitte gib dem Termin einen Namen')); return; }
    addToPhoneCalendar({ ...d, title, date: sheet.querySelector('#e-date').value || d.date, time: sheet.querySelector('#e-time').value, note: sheet.querySelector('#e-note').value.trim() });
  };
  sheet.querySelector('[data-save]').onclick = () => {
    d.title = sheet.querySelector('#e-title').value.trim();
    d.date = sheet.querySelector('#e-date').value || d.date;
    d.time = sheet.querySelector('#e-time').value;
    d.note = sheet.querySelector('#e-note').value.trim();
    if (!d.title) { toast(t('Bitte gib dem Termin einen Namen')); return; }
    if (isNew) db.events.push(d); else Object.assign(ev, d);
    sel = d.date;
    const dd = parse(d.date);
    view = { y: dd.getFullYear(), m: dd.getMonth() };
    if (db.ui.calMode === 'woche') weekStart = mondayOf(dd);
    save(); close(); toast(isNew ? t('Termin eingetragen') : t('Gespeichert'));
  };
  sheet.querySelector('[data-delete]')?.addEventListener('click', async () => {
    if (await confirmSheet(t('{x} löschen?', { x: quote(ev.title) }))) { db.events = db.events.filter(x => x.id !== ev.id); save(); toast(t('Termin gelöscht')); onDone?.(); }
  });
  if (isNew) setTimeout(() => sheet.querySelector('#e-title')?.focus(), 350);
}

// ---------- Termin in den Kalender des Handys übernehmen (.ics-Datei) ----------
function icsFor(e) {
  const clean = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const ymd = s => s.replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ziel bedeuten//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${e.id}@ziel-bedeuten`, `DTSTAMP:${stamp}`];
  if (e.time) {
    const [h, m] = e.time.split(':').map(Number);
    const s = parse(e.date); s.setHours(h, m);
    const en = new Date(s.getTime() + 60 * 60 * 1000);
    const fmt = x => `${ymd(iso(x))}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
    lines.push(`DTSTART:${fmt(s)}`, `DTEND:${fmt(en)}`);
  } else {
    const next = parse(e.date); next.setDate(next.getDate() + 1);
    lines.push(`DTSTART;VALUE=DATE:${ymd(e.date)}`, `DTEND;VALUE=DATE:${ymd(iso(next))}`);
  }
  lines.push(`SUMMARY:${clean(e.title)}`);
  if (e.note) lines.push(`DESCRIPTION:${clean(e.note)}`);
  lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${clean(e.title)}`, `TRIGGER:${e.time ? '-PT30M' : 'PT9H'}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

function addToPhoneCalendar(e) {
  const name = (e.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 40) || 'termin') + '.ics';
  return shareIcs(icsFor(e), name, e.title);
}

// Kalender-Datei ans Handy geben (wird auch von der Erinnerung benutzt)
export async function shareIcs(text, name, title) {
  const file = new File([text], name, { type: 'text/calendar' });
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // iPhone: Datei öffnen → „Zum Kalender hinzufügen“. Android: Datei laden und mit der Kalender-App öffnen.
  if (ios) {
    location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(text);
    return;
  }
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title }); return; }
  } catch (err) { if (err.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast(t('Kalender-Datei geladen'), t('Tippe sie an, um den Termin in deinen Kalender zu übernehmen.'));
}
