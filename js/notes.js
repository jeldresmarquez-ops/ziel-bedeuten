import { db, save, uid, fmtShort } from './store.js';
import { esc, ICON, COLORS, openSheet, toast, confirmSheet } from './ui.js';
import { t } from './i18n.js';

let query = '';

export function renderNotes(el) {
  const q = query.trim().toLowerCase();
  const list = db.notes
    .filter(n => !q || (n.title + ' ' + n.body).toLowerCase().includes(q))
    .sort((a, b) => (b.pinned - a.pinned) || b.updatedAt - a.updatedAt);
  el.innerHTML = `
    <header class="head">
      <div><h1>${t('Notizen')}</h1><p>${t('Gedanken, Ideen & Pläne festhalten')}</p></div>
    </header>
    <label class="card search">${ICON.search}<input id="n-search" type="search" placeholder="${t('Notizen durchsuchen')}" value="${esc(query)}"></label>
    ${list.length ? `<div class="notes">${list.map(n => `
      <button class="card note" data-note="${n.id}" style="border-top-color:${n.color}">
        ${n.pinned ? `<span class="pin">${ICON.pin}</span>` : ''}
        ${n.title ? `<h4>${esc(n.title)}</h4>` : ''}
        <p>${esc(n.body) || `<i style="color:var(--dim)">${t('Leer')}</i>`}</p>
        <small>${fmtShort(isoOf(n.updatedAt))}</small>
      </button>`).join('')}</div>`
    : `<div class="card empty"><b>${q ? t('Nichts gefunden') : t('Noch keine Notizen')}</b>${q ? t('Versuch ein anderes Wort.') : t('Tippe unten auf das Plus für deine erste Notiz.')}</div>`}`;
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
      <div class="colors" style="gap:8px">${COLORS.map(([c, n]) => `<button style="background:${c};width:32px;height:32px" class="${c === note.color ? 'on' : ''}" data-color="${c}" aria-label="${t(n)}"></button>`).join('')}</div>
      <button class="icon-btn" data-close aria-label="${t('Fertig')}" style="color:var(--accent)">${ICON.check}</button>
    </div>
    <input class="note-title" id="n-title" maxlength="100" placeholder="${t('Titel')}" value="${esc(note.title)}">
    <textarea class="note-body" id="n-body" placeholder="${t('Schreib etwas …')}">${esc(note.body)}</textarea>
    <div class="row" style="margin-top:12px">
      <button class="btn ghost" data-pin>${note.pinned ? t('Lösen') : t('Anheften')}</button>
      <button class="btn danger" data-delete>${t('Löschen')}</button>
    </div>
    <div class="hint" style="text-align:center">${t('Wird automatisch gespeichert')}</div>`,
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
    e.currentTarget.textContent = note.pinned ? t('Lösen') : t('Anheften');
    if (stored) save();
    toast(note.pinned ? t('Angeheftet') : t('Nicht mehr angeheftet'));
  };
  sheet.querySelector('[data-delete]').onclick = async () => {
    if (!stored) { close(); return; }
    if (await confirmSheet(t('Notiz wirklich löschen?'))) { db.notes = db.notes.filter(n => n.id !== note.id); save(); toast(t('Notiz gelöscht')); onDone?.(); }
  };
  if (isNew) setTimeout(() => sheet.querySelector('#n-body')?.focus(), 350);
}
