import { db, save, replaceAll, todayIso } from './store.js';
import { ICON, openSheet, closeSheet, toast, confirmSheet } from './ui.js';
import { renderGoals, newGoal } from './goals.js';
import { renderCalendar, newEvent } from './calendar.js';
import { renderNotes, newNote } from './notes.js';

// Muss zur VERSION in sw.js passen (bei jedem Update beide erhöhen).
export const VERSION = 'zb-v1.0.0';

const TABS = [
  { id: 'ziele', label: 'Ziele', icon: ICON.target, render: renderGoals, add: newGoal },
  { id: 'kalender', label: 'Kalender', icon: ICON.cal, render: renderCalendar, add: newEvent },
  { id: 'notizen', label: 'Notizen', icon: ICON.note, render: renderNotes, add: newNote },
  { id: 'mehr', label: 'Mehr', icon: ICON.gear, render: renderMore, add: newGoal },
];

const app = document.getElementById('app');
const bar = document.getElementById('tabbar');

function current() { return TABS.find(t => t.id === db.ui.tab) || TABS[0]; }

function render() {
  const t = current();
  const tab = x => `<button class="tab ${x.id === t.id ? 'on' : ''}" data-tab="${x.id}">${x.icon}<span>${x.label}</span></button>`;
  const addLabel = t.id === 'kalender' ? 'Neuer Termin' : t.id === 'notizen' ? 'Neue Notiz' : 'Neues Ziel';
  bar.innerHTML = tab(TABS[0]) + tab(TABS[1]) + `<button class="fab" id="fab" aria-label="${addLabel}">${ICON.plusBig}</button>` + tab(TABS[2]) + tab(TABS[3]);
  bar.querySelector('#fab').onclick = () => current().add(render);
  bar.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    if (db.ui.tab === b.dataset.tab) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
    db.ui.tab = b.dataset.tab; save(); render(); scrollTo(0, 0);
  });
  t.render(app);
}

// ---------- Einstellungen ----------
function renderMore(sheet) {
  const close = () => {};
  sheet.innerHTML = (`
    <header class="head"><div><h1><span class="em">⚙️</span>Mehr</h1><p>Sicherung, Updates &amp; Infos</p></div></header>
    <button class="card settings-item" data-update><span class="em">🔄</span><div><b>Nach Updates suchen</b><small>Version ${VERSION.replace('zb-v', '')}</small></div></button>
    <button class="card settings-item" data-export><span class="em">💾</span><div><b>Sicherung speichern</b><small>Alle Ziele, Termine &amp; Notizen als Datei</small></div></button>
    <label class="card settings-item" style="cursor:pointer"><span class="em">📂</span><div><b>Sicherung laden</b><small>Eine gespeicherte Datei wiederherstellen</small></div><input type="file" accept=".json,application/json" data-import hidden></label>
    <div class="card settings-item" style="cursor:default"><span class="em">🔒</span><div><b>Deine Daten bleiben bei dir</b><small>Alles wird nur auf diesem Handy gespeichert – kein Konto, keine Cloud.</small></div></div>
    <div class="card settings-item" style="cursor:default"><span class="em">📲</span><div><b>Tipp</b><small>Mit dem rosa Plus unten legst du überall Neues an: Ziele, Termine oder Notizen.</small></div></div>
    <button class="btn danger" data-wipe style="margin-top:6px">Alle Daten löschen</button>`);

  sheet.querySelector('[data-update]').onclick = () => checkUpdate(close);
  sheet.querySelector('[data-export]').onclick = exportBackup;
  sheet.querySelector('[data-import]').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || (!data.goals && !data.notes && !data.events)) throw new Error();
      if (!(await confirmSheet('Sicherung laden? Die aktuellen Daten werden ersetzt.', 'Ja, laden'))) return;
      replaceAll(data); render(); toast('Sicherung geladen ✓');
    } catch { toast('Diese Datei ist keine gültige Sicherung'); }
  };
  sheet.querySelector('[data-wipe]').onclick = async () => {
    if (await confirmSheet('Wirklich ALLES löschen? Das kann nicht rückgängig gemacht werden.', 'Alles löschen')) {
      replaceAll({}); render(); toast('Alle Daten gelöscht');
    }
  };
}

async function exportBackup() {
  const json = JSON.stringify({ app: 'Ziel bedeuten', version: VERSION, saved: new Date().toISOString(), goals: db.goals, events: db.events, notes: db.notes }, null, 2);
  const name = `ziel-bedeuten-sicherung-${todayIso()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Ziel bedeuten – Sicherung' }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Sicherung gespeichert 💾');
}

async function checkUpdate(closeSettings) {
  toast('Suche nach Updates …', '', 1500);
  try {
    const txt = await (await fetch('sw.js?check=' + Date.now(), { cache: 'no-store' })).text();
    const server = (txt.match(/VERSION = '([^']+)'/) || [])[1];
    if (!server) throw new Error();
    if (server === VERSION) { toast('Du hast die neueste Version ✓', `Version ${VERSION.replace('zb-v', '')}`); return; }
    closeSettings();
    const { sheet } = openSheet(`
      <div class="sheet-h"><h3>Update verfügbar 🎉</h3></div>
      <p style="color:var(--muted);margin:0 0 16px">Neue Version ${server.replace('zb-v', '')} (du hast ${VERSION.replace('zb-v', '')}). Deine Ziele, Termine und Notizen bleiben erhalten.</p>
      <div class="btns"><button class="btn" data-go>Jetzt aktualisieren</button><button class="btn ghost" data-close>Später</button></div>`);
    sheet.querySelector('[data-go]').onclick = async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
      const regs = await navigator.serviceWorker?.getRegistrations() || [];
      await Promise.all(regs.map(r => r.update().catch(() => {})));
      location.reload();
    };
  } catch { toast('Keine Verbindung', 'Bitte später nochmal versuchen.'); }
}

// ---------- Start ----------
render();
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
// Um Mitternacht / beim Zurückkehren neu zeichnen (z. B. „heute fällig“)
let lastDay = todayIso();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && todayIso() !== lastDay) { lastDay = todayIso(); closeSheet(); render(); }
});
