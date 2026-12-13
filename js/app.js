import { db, save, replaceAll, todayIso } from './store.js';
import { ICON, esc, openSheet, closeSheet, toast, confirmSheet } from './ui.js';
import { renderGoals, newGoal, parseShared, acceptShared } from './goals.js';
import { quoteOfDay } from './quotes.js';
import { applyTheme, ACCENTS, BACKGROUNDS, DEFAULT_THEME } from './theme.js';

applyTheme(db.ui.theme);
import { renderCalendar, newEvent } from './calendar.js';
import { renderNotes, newNote } from './notes.js';

// Muss zur VERSION in sw.js passen (bei jedem Update beide erhöhen).
export const VERSION = 'zb-v1.1.0';

const TABS = [
  { id: 'ziele', label: 'Ziele', icon: ICON.target, render: renderGoals, add: newGoal },
  { id: 'kalender', label: 'Kalender', icon: ICON.cal, render: renderCalendar, add: newEvent },
  { id: 'notizen', label: 'Notizen', icon: ICON.note, render: renderNotes, add: newNote },
  { id: 'mehr', label: 'Mehr', icon: ICON.gear, render: renderMore, add: newGoal },
];

const app = document.getElementById('app');
const bar = document.getElementById('tabbar');

function current() { return TABS.find(t => t.id === db.ui.tab) || TABS[0]; }

// Tab-Leiste wird einmal gebaut; beim Wechsel gleitet die Markierung zum neuen Tab.
function buildBar() {
  const tab = x => `<button class="tab" data-tab="${x.id}">${x.icon}<span>${x.label}</span></button>`;
  bar.innerHTML = `<span class="tab-ind"></span>` + tab(TABS[0]) + tab(TABS[1]) + `<button class="fab" id="fab" aria-label="Neu">${ICON.plusBig}</button>` + tab(TABS[2]) + tab(TABS[3]);
  bar.querySelector('#fab').onclick = () => current().add(render);
  bar.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));
}

function markTab() {
  const t = current();
  bar.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t.id));
  const on = bar.querySelector('.tab.on');
  const ind = bar.querySelector('.tab-ind');
  if (on && ind) { ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`; }
}

let busy = false;
function go(id) {
  if (db.ui.tab === id) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (busy) return;
  const from = TABS.findIndex(t => t.id === db.ui.tab);
  const to = TABS.findIndex(t => t.id === id);
  const dir = to > from ? 'r' : 'l';
  // Alte Seite als Bild-Kopie stehen lassen und wegschieben, neue Seite schiebt sich darüber
  const ghost = app.cloneNode(true);
  ghost.removeAttribute('id');
  ghost.className = 'ghost out-' + (dir === 'r' ? 'l' : 'r');
  ghost.style.top = -scrollY + 'px';
  document.body.insertBefore(ghost, app);
  busy = true;
  setTimeout(() => { ghost.remove(); busy = false; }, 800);
  db.ui.tab = id; save();
  scrollTo(0, 0);
  render(dir);
}

function render(dir) {
  const t = current();
  markTab();
  t.render(app);
  app.classList.remove('enter-r', 'enter-l');
  if (dir) {
    void app.offsetWidth; // Animation neu starten
    app.classList.add('enter-' + dir);
    clearTimeout(render.t);
    render.t = setTimeout(() => app.classList.remove('enter-r', 'enter-l'), 850); // Sicherheit: nie halb verschoben stehen bleiben
  }
}

// ---------- Einstellungen ----------
const theme = () => ({ ...DEFAULT_THEME, ...(db.ui.theme || {}) });
function renderMore(sheet) {
  const close = () => {};
  sheet.innerHTML = (`
    <header class="head"><div><h1>Mehr</h1><p>Sicherung, Updates &amp; Infos</p></div></header>
    <div class="card about"><img src="icons/farben/${theme().icon}-192.png" data-app-icon="192" alt="" width="56" height="56"><div><b>Ziel bedeuten</b><small>Version ${VERSION.replace('zb-v', '')}</small></div></div>
    <div class="section small"><h2>Design</h2></div>
    <div class="card design">
      <div class="field"><label>Knöpfe &amp; Akzente</label><div class="swatches">${Object.entries(ACCENTS).map(([k, a]) => `<button class="${theme().accent === k ? 'on' : ''}" data-accent="${k}" aria-label="${a.name}"><i style="background:${a.c}"></i><span>${a.name}</span></button>`).join('')}</div></div>
      <div class="field"><label>Hintergrund</label><div class="bgs">${Object.entries(BACKGROUNDS).map(([k, b]) => `<button class="${theme().bg === k ? 'on' : ''}" data-bg="${k}"><i style="background:linear-gradient(135deg, ${b.v[5]}, ${b.v[0]} 70%)"><em style="background:${b.v[1]}"></em></i><span>${b.name}</span></button>`).join('')}</div></div>
      <div class="field" style="margin-bottom:0"><label>App-Icon</label><div class="icon-pick">${Object.entries(ACCENTS).map(([k, a]) => `<button class="${theme().icon === k ? 'on' : ''}" data-icon-color="${k}" aria-label="${a.name}"><img src="icons/farben/${k}-192.png" alt=""></button>`).join('')}</div>
        <div class="hint">Ändert das Icon in der App sofort. Das Symbol auf dem Home-Bildschirm legt das Handy beim Installieren fest – es bleibt, bis die App neu hinzugefügt wird.</div></div>
    </div>
    <div class="section small"><h2>Allgemein</h2></div>
    <button class="card settings-item" data-update><span class="si">${ICON.refresh}</span><div><b>Nach Updates suchen</b><small>Neue Funktionen holen</small></div></button>
    <button class="card settings-item" data-export><span class="si">${ICON.download}</span><div><b>Sicherung speichern</b><small>Alle Ziele, Termine &amp; Notizen als Datei</small></div></button>
    <label class="card settings-item" style="cursor:pointer"><span class="si">${ICON.upload}</span><div><b>Sicherung laden</b><small>Eine gespeicherte Datei wiederherstellen</small></div><input type="file" accept=".json,application/json" data-import hidden></label>
    <div class="card settings-item" style="cursor:default"><span class="si">${ICON.lock}</span><div><b>Deine Daten bleiben bei dir</b><small>Alles wird nur auf diesem Handy gespeichert – kein Konto, keine Cloud.</small></div></div>
    <div class="card settings-item" style="cursor:default"><span class="si">${ICON.bulb}</span><div><b>Tipp</b><small>Fang immer mit dem schwersten Ziel an – danach wird jedes weitere leichter.</small></div></div>
    <button class="btn danger" data-wipe style="margin-top:6px">Alle Daten löschen</button>`);

  const pick = (attr, key) => sheet.querySelectorAll(`[${attr}]`).forEach(b => b.onclick = () => {
    db.ui.theme = { ...theme(), [key]: b.getAttribute(attr) };
    save(); applyTheme(db.ui.theme);
    sheet.querySelectorAll(`[${attr}]`).forEach(x => x.classList.toggle('on', x === b));
  });
  pick('data-accent', 'accent'); pick('data-bg', 'bg'); pick('data-icon-color', 'icon');
  sheet.querySelector('[data-update]').onclick = () => checkUpdate(close);
  sheet.querySelector('[data-export]').onclick = exportBackup;
  sheet.querySelector('[data-import]').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || (!data.goals && !data.notes && !data.events)) throw new Error();
      if (!(await confirmSheet('Sicherung laden? Die aktuellen Daten werden ersetzt.', 'Ja, laden'))) return;
      replaceAll(data); render(); toast('Sicherung geladen');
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
  toast('Sicherung gespeichert');
}

async function checkUpdate(closeSettings) {
  toast('Suche nach Updates', '', 1500);
  try {
    const txt = await (await fetch('sw.js?check=' + Date.now(), { cache: 'no-store' })).text();
    const server = (txt.match(/VERSION = '([^']+)'/) || [])[1];
    if (!server) throw new Error();
    if (server === VERSION) { toast('Du hast die neueste Version', `Version ${VERSION.replace('zb-v', '')}`); return; }
    closeSettings();
    const { sheet } = openSheet(`
      <div class="sheet-h"><h3>Update verfügbar</h3></div>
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
buildBar();
render();
addEventListener('resize', markTab);
document.fonts?.ready.then(markTab);
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && location.hostname !== 'localhost') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Startbildschirm: Name, Spruch, Tipp und ein Lade-Knopf – danach öffnet sich die App.
const splash = document.getElementById('splash');
const [sq, sa] = quoteOfDay();
splash.querySelector('.sp-quote').innerHTML = `„${esc(sq)}“${sa ? `<small>${esc(sa)}</small>` : ''}`;
const openApp = () => {
  if (splash.classList.contains('gone')) return;
  splash.classList.add('gone');
  setTimeout(() => splash.remove(), 600);
  markTab();
  // Geteiltes Ziel aus einem Link (#ziel=…)
  const shared = parseShared(location.hash);
  if (shared) { history.replaceState(null, '', location.pathname); acceptShared(shared, () => render()); }
};
setTimeout(() => { splash.querySelector('.sp-btn').classList.add('ready'); splash.querySelector('.sp-btn span').textContent = 'Los geht’s'; }, 1900);
setTimeout(openApp, 2400);
splash.querySelector('.sp-btn').onclick = openApp;

// Beim Zurückkehren an einem neuen Tag neu zeichnen
let lastDay = todayIso();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && todayIso() !== lastDay) { lastDay = todayIso(); closeSheet(); render(); }
});
