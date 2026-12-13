import { db, save, uid, iso, parse, todayIso, MONTHS, WD_SHORT, WD_LONG, fmtLong, pad } from './store.js';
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
  const goals = db.goals.filter(g => g.deadline === date && !g.done);
  return { evs, goals };
}

export function newEvent(onDone) { editEvent(null, onDone, sel); }

export function renderCalendar(el) {
  const mode = db.ui.calMode;
  el.innerHTML = `
    <header class="head">
      <div><h1><span class="em">📅</span>Kalender</h1><p>Deine wichtigen Termine im Blick</p></div>
    </header>
    <div class="seg" style="margin-bottom:16px">
      <button class="${mode === 'monat' ? 'on' : ''}" data-mode="monat">Monat</button>
      <button class="${mode === 'woche' ? 'on' : ''}" data-mode="woche">Wochenplan</button>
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
    const dots = [...goals.map(() => '#ff8fab'), ...evs.map(e => e.color)].slice(0, 3);
    cells.push(`<button class="day ${d.getMonth() !== view.m ? 'out' : ''} ${s === today ? 'today' : ''} ${s === sel ? 'sel' : ''}" data-day="${s}">
      <span class="n">${d.getDate()}</span><span class="dots">${dots.map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`);
  }
  const { evs, goals } = itemsOn(sel);
  el.innerHTML = `
    <section class="card cal">
      <div class="cal-head">
        <h3>${MONTHS[view.m]} ${view.y}</h3>
        <div class="cal-nav">
          <button class="today-btn" data-today>Heute</button>
          <button data-prev aria-label="Vorheriger Monat">${ICON.left}</button>
          <button data-next aria-label="Nächster Monat">${ICON.right}</button>
        </div>
      </div>
      <div class="wd">${WD_SHORT.map(w => `<span>${w}</span>`).join('')}</div>
      <div class="grid">${cells.join('')}</div>
    </section>
    <div class="dayhead"><h2>${sel === today ? 'Heute · ' : ''}${fmtLong(sel)}</h2>
      <button class="wday-add" data-add aria-label="Termin hinzufügen">${ICON.plus}</button></div>
    <div class="list">
      ${goals.map(g => `<button class="card ev" data-goal="${g.id}"><span class="stripe" style="background:#ff8fab"></span>
        <div class="body"><div class="title">${g.emoji} ${esc(g.title)}</div><div class="meta">Ziel-Frist 🎯</div></div></button>`).join('')}
      ${evs.map(e => `<button class="card ev" data-ev="${e.id}"><span class="stripe" style="background:${e.color}"></span>
        <div class="body"><div class="title">${esc(e.title)}</div><div class="meta">${e.time ? e.time + ' Uhr' : 'Ganztägig'}${e.note ? ' · ' + esc(e.note.split('\n')[0]) : ''}</div></div></button>`).join('')}
      ${!goals.length && !evs.length ? `<div class="card empty" style="padding:24px"><span class="em" style="font-size:34px">🗓️</span>Keine Termine an diesem Tag.<br>Tippe auf <b style="display:inline;color:var(--accent)">+</b>, um einen einzutragen.</div>` : ''}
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
  const range = weekStart.getMonth() === end.getMonth()
    ? `${weekStart.getDate()}.–${end.getDate()}. ${MONTHS[end.getMonth()]}`
    : `${weekStart.getDate()}. ${MONTHS[weekStart.getMonth()].slice(0, 3)} – ${end.getDate()}. ${MONTHS[end.getMonth()].slice(0, 3)}`;
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  el.innerHTML = `
    <section class="card cal" style="padding-bottom:16px">
      <div class="cal-head" style="padding-bottom:0">
        <h3>KW ${kw(weekStart)}<small style="display:block;color:var(--muted);font-weight:500;font-size:13px;margin-top:2px">${range}</small></h3>
        <div class="cal-nav">
          <button class="today-btn" data-today>Heute</button>
          <button data-prev aria-label="Vorherige Woche">${ICON.left}</button>
          <button data-next aria-label="Nächste Woche">${ICON.right}</button>
        </div>
      </div>
    </section>
    <div class="week" style="margin-top:12px">
      ${days.map(d => {
        const s = iso(d);
        const { evs, goals } = itemsOn(s);
        return `<div class="card wday ${s === today ? 'is-today' : ''}">
          <div class="wday-h"><b>${WD_LONG[d.getDay()]}<small>${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${s === today ? ' · Heute' : ''}</small></b>
            <button class="wday-add" data-add-day="${s}" aria-label="Termin hinzufügen">${ICON.plus}</button></div>
          <div class="wday-list">${goals.map(g => `<button class="pill" data-goal="${g.id}"><i style="background:#ff8fab"></i><span>${g.emoji} ${esc(g.title)}</span><small>Frist</small></button>`).join('')}${evs.map(e => `<button class="pill" data-ev="${e.id}"><i style="background:${e.color}"></i><span>${esc(e.title)}</span><small>${e.time || ''}</small></button>`).join('')}</div>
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
    <div class="sheet-h"><h3>${isNew ? 'Neuer Termin' : 'Termin bearbeiten'}</h3><button class="icon-btn" data-close aria-label="Schließen">${ICON.close}</button></div>
    <div class="field"><label>Was steht an?</label><input class="inp" id="e-title" maxlength="80" placeholder="z. B. Arzttermin" value="${esc(d.title)}"></div>
    <div class="field row">
      <div><label>Datum</label><input class="inp" id="e-date" type="date" value="${d.date}"></div>
      <div><label>Uhrzeit (freiwillig)</label><input class="inp" id="e-time" type="time" value="${d.time}"></div>
    </div>
    <div class="field"><label>Farbe</label><div class="colors">${COLORS.map(([c, n]) => `<button style="background:${c}" class="${c === d.color ? 'on' : ''}" data-color="${c}" aria-label="${n}"></button>`).join('')}</div></div>
    <div class="field"><label>Notiz (freiwillig)</label><textarea class="inp" id="e-note" maxlength="300" placeholder="Ort, Details …">${esc(d.note)}</textarea></div>
    <div class="btns">
      <button class="btn" data-save>${isNew ? 'Termin speichern' : 'Änderungen speichern'}</button>
      ${!isNew ? '<button class="btn danger" data-delete>Termin löschen</button>' : ''}
    </div>`, { onClose: onDone });
  sheet.querySelectorAll('[data-color]').forEach(b => b.onclick = () => {
    d.color = b.dataset.color;
    sheet.querySelectorAll('[data-color]').forEach(x => x.classList.toggle('on', x === b));
  });
  sheet.querySelector('[data-save]').onclick = () => {
    d.title = sheet.querySelector('#e-title').value.trim();
    d.date = sheet.querySelector('#e-date').value || d.date;
    d.time = sheet.querySelector('#e-time').value;
    d.note = sheet.querySelector('#e-note').value.trim();
    if (!d.title) { toast('Bitte gib dem Termin einen Namen ✍️'); return; }
    if (isNew) db.events.push(d); else Object.assign(ev, d);
    sel = d.date;
    const dd = parse(d.date);
    view = { y: dd.getFullYear(), m: dd.getMonth() };
    if (db.ui.calMode === 'woche') weekStart = mondayOf(dd);
    save(); close(); toast(isNew ? 'Termin eingetragen 📅' : 'Gespeichert ✓');
  };
  sheet.querySelector('[data-delete]')?.addEventListener('click', async () => {
    if (await confirmSheet(`„${ev.title}“ löschen?`)) { db.events = db.events.filter(x => x.id !== ev.id); save(); toast('Termin gelöscht'); onDone?.(); }
  });
  if (isNew) setTimeout(() => sheet.querySelector('#e-title')?.focus(), 350);
}
