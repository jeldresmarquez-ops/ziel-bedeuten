import { db, save, replaceAll, todayIso } from './store.js';
import { ICON, esc, openSheet, closeSheet, toast, confirmSheet } from './ui.js';
import { renderGoals, newGoal, parseShared, acceptShared, rollRecurring } from './goals.js';
import { migrateLog, openStats } from './stats.js';
import { openReminder, reminderLabel } from './remind.js';
import { quoteOfDay } from './quotes.js';
import { applyTheme, ACCENTS, BACKGROUNDS, DEFAULT_THEME } from './theme.js';
import { t, lang, setLang, quote } from './i18n.js';

setLang(db.ui.lang);
// Animationen an/aus (Standard: an)
const motion = () => db.ui.motion !== false;
const applyMotion = () => document.documentElement.classList.toggle('no-motion', !motion());
applyMotion();
applyTheme(db.ui.theme);
import { renderCalendar, newEvent } from './calendar.js';
import { renderNotes, newNote } from './notes.js';

// Muss zur VERSION in sw.js passen (bei jedem Update beide erhöhen).
export const VERSION = 'zb-v1.8.0';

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
  const tab = x => `<button class="tab" data-tab="${x.id}">${x.icon}<span>${t(x.label)}</span></button>`;
  bar.innerHTML = `<span class="tab-ind"></span>` + tab(TABS[0]) + tab(TABS[1]) + `<button class="fab" id="fab" aria-label="${t('Neu')}">${ICON.plusBig}</button>` + tab(TABS[2]) + tab(TABS[3]);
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
  if (!motion()) { db.ui.tab = id; save(); scrollTo(0, 0); render(); return; }
  // Sanft: alte Seite blendet kurz aus, neue blendet weich ein
  busy = true;
  db.ui.tab = id; save();
  markTab();
  app.classList.remove('enter');
  app.classList.add('leave');
  setTimeout(() => { app.classList.remove('leave'); scrollTo(0, 0); render(dir); busy = false; }, 180);
}

function render(dir) {
  rollRecurring();
  const t = current();
  markTab();
  t.render(app);
  app.classList.remove('enter');
  if (dir) {
    void app.offsetWidth; // Animation neu starten
    app.classList.add('enter');
    clearTimeout(render.t);
    render.t = setTimeout(() => app.classList.remove('enter'), 600); // Sicherheit: nie halb ausgeblendet stehen bleiben
  }
}

// ---------- Einstellungen ----------
const theme = () => ({ ...DEFAULT_THEME, ...(db.ui.theme || {}) });
function renderMore(sheet) {
  const close = () => {};
  sheet.innerHTML = (`
    <header class="head"><div><h1>${t('Mehr')}</h1><p>${t('Sicherung, Updates & Infos')}</p></div></header>
    <div class="card about"><img src="icons/farben/${theme().icon}-192.png" data-app-icon="192" alt="" width="56" height="56"><div><b>Ziel bedeuten</b><small>Version ${VERSION.replace('zb-v', '')}</small></div></div>
    <div class="section small"><h2>${t('Sprache')}</h2></div>
    <div class="seg" style="margin-bottom:18px"><button class="${lang === 'de' ? 'on' : ''}" data-lang="de">Deutsch</button><button class="${lang === 'en' ? 'on' : ''}" data-lang="en">English</button></div>
    <div class="section small"><h2>${t('Design')}</h2></div>
    <div class="card design">
      <div class="field"><label>${t('Knöpfe & Akzente')}</label><div class="swatches">${Object.entries(ACCENTS).map(([k, a]) => `<button class="${theme().accent === k ? 'on' : ''}" data-accent="${k}" aria-label="${t(a.name)}"><i style="background:${a.c}"></i><span>${t(a.name)}</span></button>`).join('')}</div></div>
      <div class="field"><label>${t('Hintergrund')}</label><div class="bgs">${Object.entries(BACKGROUNDS).map(([k, b]) => `<button class="${theme().bg === k ? 'on' : ''}" data-bg="${k}"><i style="background:linear-gradient(135deg, ${b.v[5]}, ${b.v[0]} 70%)"><em style="background:${b.v[1]}"></em></i><span>${t(b.name)}</span></button>`).join('')}</div></div>
      <div class="field" style="margin-bottom:0"><label>${t('App-Icon')}</label><div class="icon-pick">${Object.entries(ACCENTS).map(([k, a]) => `<button class="${theme().icon === k ? 'on' : ''}" data-icon-color="${k}" aria-label="${t(a.name)}"><img src="icons/farben/${k}-192.png" alt=""></button>`).join('')}</div>
        <div class="hint">${t('Ändert das Icon in der App sofort. Das Symbol auf dem Home-Bildschirm legt das Handy beim Installieren fest – es bleibt, bis die App neu hinzugefügt wird.')}</div></div>
    </div>
    <div class="section small"><h2>${t('Animationen')}</h2></div>
    <div class="seg" style="margin-bottom:8px"><button class="${motion() ? 'on' : ''}" data-motion="on">${t('An')}</button><button class="${motion() ? '' : 'on'}" data-motion="off">${t('Aus')}</button></div>
    <div class="hint" style="margin:0 4px 6px">${t('Seitenwechsel, Farbübergänge und Blubber-Balken. Bei „Aus“ ist alles ruhig und ändert sich sofort.')}</div>
    <div class="section small"><h2>${t('Allgemein')}</h2></div>
    <button class="card settings-item" data-remind><span class="si">${ICON.bell}</span><div><b>${t('Erinnerung')}</b><small>${reminderLabel()}</small></div></button>
    <button class="card settings-item" data-stats><span class="si">${ICON.chart}</span><div><b>${t('Statistik')}</b><small>${t('Serie, erreichte Ziele & dein stärkster Tag')}</small></div></button>
    <button class="card settings-item" data-update><span class="si">${ICON.refresh}</span><div><b>${t('Nach Updates suchen')}</b><small>${t('Neue Funktionen holen')}</small></div></button>
    <button class="card settings-item" data-export><span class="si">${ICON.download}</span><div><b>${t('Sicherung speichern')}</b><small>${t('Alle Ziele, Termine & Notizen als Datei')}</small></div></button>
    <label class="card settings-item" style="cursor:pointer"><span class="si">${ICON.upload}</span><div><b>${t('Sicherung laden')}</b><small>${t('Eine gespeicherte Datei wiederherstellen')}</small></div><input type="file" accept=".json,application/json" data-import hidden></label>
    <div class="card settings-item" style="cursor:default"><span class="si">${ICON.lock}</span><div><b>${t('Deine Daten bleiben bei dir')}</b><small>${t('Alles wird nur auf diesem Handy gespeichert – kein Konto, keine Cloud.')}</small></div></div>
    <div class="card settings-item" style="cursor:default"><span class="si">${ICON.bulb}</span><div><b>${t('Tipp')}</b><small>${t('Fang immer mit dem schwersten Ziel an – danach wird jedes weitere leichter.')}</small></div></div>
    <button class="btn danger" data-wipe style="margin-top:6px">${t('Alle Daten löschen')}</button>`);

  const pick = (attr, key) => sheet.querySelectorAll(`[${attr}]`).forEach(b => b.onclick = () => {
    db.ui.theme = { ...theme(), [key]: b.getAttribute(attr) };
    save(); applyTheme(db.ui.theme, { animate: motion() });
    sheet.querySelectorAll(`[${attr}]`).forEach(x => x.classList.toggle('on', x === b));
  });
  sheet.querySelectorAll('[data-motion]').forEach(b => b.onclick = () => {
    db.ui.motion = b.dataset.motion === 'on'; save(); applyMotion();
    sheet.querySelectorAll('[data-motion]').forEach(x => x.classList.toggle('on', x === b));
  });
  sheet.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => {
    if (b.dataset.lang === lang) return;
    db.ui.lang = b.dataset.lang; save(); setLang(db.ui.lang);
    buildBar(); render();
  });
  pick('data-accent', 'accent'); pick('data-bg', 'bg'); pick('data-icon-color', 'icon');
  sheet.querySelector('[data-update]').onclick = () => checkUpdate(close);
  sheet.querySelector('[data-stats]').onclick = () => openStats();
  sheet.querySelector('[data-remind]').onclick = () => openReminder(render);
  sheet.querySelector('[data-export]').onclick = exportBackup;
  sheet.querySelector('[data-import]').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || (!data.goals && !data.notes && !data.events)) throw new Error();
      if (!(await confirmSheet(t('Sicherung laden? Die aktuellen Daten werden ersetzt.'), t('Ja, laden')))) return;
      replaceAll(data); render(); toast(t('Sicherung geladen'));
    } catch { toast(t('Diese Datei ist keine gültige Sicherung')); }
  };
  sheet.querySelector('[data-wipe]').onclick = async () => {
    if (await confirmSheet(t('Wirklich ALLES löschen? Das kann nicht rückgängig gemacht werden.'), t('Alles löschen'))) {
      replaceAll({}); render(); toast(t('Alle Daten gelöscht'));
    }
  };
}

async function exportBackup() {
  const json = JSON.stringify({ app: 'Ziel bedeuten', version: VERSION, saved: new Date().toISOString(), goals: db.goals, events: db.events, notes: db.notes, log: db.log }, null, 2);
  const name = `ziel-bedeuten-sicherung-${todayIso()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: t('Ziel bedeuten – Sicherung') }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast(t('Sicherung gespeichert'));
}

async function checkUpdate(closeSettings) {
  toast(t('Suche nach Updates'), '', 1500);
  try {
    const txt = await (await fetch('sw.js?check=' + Date.now(), { cache: 'no-store' })).text();
    const server = (txt.match(/VERSION = '([^']+)'/) || [])[1];
    if (!server) throw new Error();
    if (server === VERSION) { toast(t('Du hast die neueste Version'), `Version ${VERSION.replace('zb-v', '')}`); return; }
    closeSettings();
    const { sheet } = openSheet(`
      <div class="sheet-h"><h3>${t('Update verfügbar')}</h3></div>
      <p style="color:var(--muted);margin:0 0 16px">${t('Neue Version {a} (du hast {b}). Deine Ziele, Termine und Notizen bleiben erhalten.', { a: server.replace('zb-v', ''), b: VERSION.replace('zb-v', '') })}</p>
      <div class="btns"><button class="btn" data-go>${t('Jetzt aktualisieren')}</button><button class="btn ghost" data-close>${t('Später')}</button></div>`);
    sheet.querySelector('[data-go]').onclick = async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
      const regs = await navigator.serviceWorker?.getRegistrations() || [];
      await Promise.all(regs.map(r => r.update().catch(() => {})));
      location.reload();
    };
  } catch { toast(t('Keine Verbindung'), t('Bitte später nochmal versuchen.')); }
}

// ---------- Start ----------
migrateLog();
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
splash.querySelector('.sp-quote').innerHTML = `${quote(esc(sq))}${sa ? `<small>${esc(sa)}</small>` : ''}`;
splash.querySelector('.sp-tip').innerHTML = `<b>${t('Tipp')}</b>${t('Fang immer mit dem schwersten Ziel an – danach Schritt für Schritt bis zum leichtesten.')}`;
splash.querySelector('.sp-btn span').textContent = t('Wird geladen');
const openApp = () => {
  if (splash.classList.contains('gone')) return;
  splash.classList.add('gone');
  setTimeout(() => splash.remove(), 900);
  markTab();
  // Geteiltes Ziel aus einem Link (#ziel=…)
  const shared = parseShared(location.hash);
  if (shared) { history.replaceState(null, '', location.pathname); acceptShared(shared, () => render()); }
};
const LOAD_MS = 7000; // Ladebalken läuft 7 Sekunden
splash.style.setProperty('--load', LOAD_MS + 'ms');
setTimeout(() => { splash.querySelector('.sp-btn').classList.add('ready'); splash.querySelector('.sp-btn span').textContent = t('Los geht’s'); }, LOAD_MS);
setTimeout(openApp, LOAD_MS + 600);
splash.querySelector('.sp-btn').onclick = () => { if (splash.querySelector('.sp-btn.ready')) openApp(); };

// Beim Zurückkehren an einem neuen Tag neu zeichnen
let lastDay = todayIso();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && todayIso() !== lastDay) { lastDay = todayIso(); closeSheet(); render(); }
});
