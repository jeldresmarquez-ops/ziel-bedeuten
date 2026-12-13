import { db, save, uid, fmtShort } from './store.js';
import { esc, ICON, COLORS, openSheet, toast, confirmSheet } from './ui.js';

let query = '';

export function renderNotes(el) {
  const q = query.trim().toLowerCase();
  const list = db.notes
    .filter(n => !q || (n.title + ' ' + n.body).toLowerCase().includes(q))
    .sort((a, b) => (b.pinned - a.pinned) || b.updatedAt - a.updatedAt);
  el.innerHTML = `
    <header class="head">
      <div><h1><span class="em">📝</span>Notizen</h1><p>Gedanken, Ideen &amp; Pläne festhalten</p></div>
    </header>
    <label class="card search">${ICON.search}<input id="n-search" type="search" placeholder="Notizen durchsuchen" value="${esc(query)}"></label>
    ${list.length ? `<div class="notes">${list.map(n => `
      <button class="card note" data-note="${n.id}" style="border-top-color:${n.color}">
        ${n.pinned ? '<span class="pin">📌</span>' : ''}
        ${n.title ? `<h4>${esc(n.title)}</h4>` : ''}
        <p>${esc(n.body) || '<i style="color:var(--dim)">Leer</i>'}</p>
        <small>${fmtShort(isoOf(n.updatedAt))}</small>
      </button>`).join('')}</div>`
    : `<div class="card empty"><span class="em">${q ? '🔍' : '🗒️'}</span><b>${q ? 'Nichts gefunden' : 'Noch keine Notizen'}</b>${q ? 'Versuch ein anderes Wort.' : 'Tippe unten auf <b style="display:inline;color:var(--accent)">+</b> für deine erste Notiz.'}</div>`}`;
  const s = el.querySelector('#n-search');
  s.oninput = () => { query = s.value; const pos = s.selectionStart; renderNotes(el); const n = el.querySelector('#n-search'); n.focus(); n.setSelectionRange(pos, pos); };
  el.querySelectorAll('[data-note]').forEach(b => b.onclick = () => editNote(db.notes.find(n => n.id === b.dataset.note), () => renderNotes(el)));
}

const isoOf = ts => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function newNote(onDone) {
  const n = { id: uid(), title: '', body: '', color: COLORS[1][0], pinned: false, updatedAt: Date.now(), isNew: true };
  editNote(n, onDone);
}

function editNote(note, onDone) {
  const isNew = !!note.isNew;
  delete note.isNew;
  let stored = !isNew;
  const { sheet, close } = openSheet(`
    <div class="sheet-h">
      <div class="colors" style="gap:8px">${COLORS.map(([c, n]) => `<button style="background:${c};width:28px;height:28px" class="${c === note.color ? 'on' : ''}" data-color="${c}" aria-label="${n}"></button>`).join('')}</div>
      <button class="icon-btn" data-close aria-label="Fertig" style="color:var(--accent)">${ICON.check}</button>
    </div>
    <input class="note-title" id="n-title" maxlength="100" placeholder="Titel" value="${esc(note.title)}">
    <textarea class="note-body" id="n-body" placeholder="Schreib etwas …">${esc(note.body)}</textarea>
    <div class="row" style="margin-top:12px">
      <button class="btn ghost" data-pin>${note.pinned ? '📌 Lösen' : '📌 Anheften'}</button>
      <button class="btn danger" data-delete>Löschen</button>
    </div>
    <div class="hint" style="text-align:center">Wird automatisch gespeichert</div>`,
    { full: true, onClose: () => {
      if (!note.title.trim() && !note.body.trim()) { db.notes = db.notes.filter(n => n.id !== note.id); save(); }
      onDone?.();
    } });

  const persist = () => {
    note.title = sheet.querySelector('#n-title').value;
    note.body = sheet.querySelector('#n-body').value;
    note.updatedAt = Date.now();
    if (!stored && (note.title.trim() || note.body.trim())) { db.notes.push(note); stored = true; }
    save();
  };
  sheet.querySelector('#n-title').oninput = persist;
  sheet.querySelector('#n-body').oninput = persist;
  sheet.querySelectorAll('[data-color]').forEach(b => b.onclick = () => {
    note.color = b.dataset.color;
    sheet.querySelectorAll('[data-color]').forEach(x => x.classList.toggle('on', x === b));
    if (stored) save();
  });
  sheet.querySelector('[data-pin]').onclick = e => {
    note.pinned = !note.pinned;
    e.currentTarget.textContent = note.pinned ? '📌 Lösen' : '📌 Anheften';
    if (stored) save();
    toast(note.pinned ? 'Angeheftet 📌' : 'Nicht mehr angeheftet');
  };
  sheet.querySelector('[data-delete]').onclick = async () => {
    if (!stored) { close(); return; }
    if (await confirmSheet('Notiz wirklich löschen?')) { db.notes = db.notes.filter(n => n.id !== note.id); save(); toast('Notiz gelöscht'); onDone?.(); }
  };
  if (isNew) setTimeout(() => sheet.querySelector('#n-body')?.focus(), 350);
}
