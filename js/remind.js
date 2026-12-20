// Tägliche Erinnerung.
// Läuft über den Kalender des Handys (wiederkehrender Termin mit Hinweis) –
// so klingelt es zuverlässig, auch wenn die App geschlossen ist, ohne Konto und ohne Server.
// Zusätzlich zeigt die App selbst ab der Uhrzeit einen ruhigen Hinweis, wenn noch Tagesziele offen sind.

import { db, save, todayIso, iso, pad } from './store.js';
import { t } from './i18n.js';
import { ICON, openSheet, toast } from './ui.js';
import { shareIcs } from './calendar.js';

const APP_URL = 'https://jeldresmarquez-ops.github.io/ziel-bedeuten/';

export const reminder = () => db.ui.reminder || null;

export function reminderLabel() {
  const r = reminder();
  if (!r) return t('Aus – tippen zum Einrichten');
  return (r.days === 'werktags' ? t('Mo – Fr um {z} Uhr', { z: r.time }) : t('Jeden Tag um {z} Uhr', { z: r.time }));
}

const isDay = (r, d = new Date()) => r.days !== 'werktags' || (d.getDay() >= 1 && d.getDay() <= 5);

// Soll der Hinweis in der App gerade sichtbar sein?
export function reminderDue() {
  const r = reminder();
  if (!r || db.ui.remindSeen === todayIso()) return false;
  const now = new Date();
  if (!isDay(r, now)) return false;
  const [h, m] = r.time.split(':').map(Number);
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
}

export function dismissReminder() { db.ui.remindSeen = todayIso(); save(); }

function icsReminder(r) {
  const [h, m] = r.time.split(':').map(Number);
  const start = new Date(); start.setHours(h, m, 0, 0);
  if (start < new Date()) start.setDate(start.getDate() + 1);
  while (!isDay(r, start)) start.setDate(start.getDate() + 1);
  const end = new Date(start.getTime() + 10 * 60 * 1000);
  const fmt = x => `${iso(x).replace(/-/g, '')}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const title = t('Ziel bedeuten – Schau auf deine Ziele');
  const text = t('Was steht heute noch offen? Ein kleiner Schritt reicht.');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ziel bedeuten//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', 'UID:erinnerung@ziel-bedeuten', `DTSTAMP:${stamp}`,
    `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
    r.days === 'werktags' ? 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR' : 'RRULE:FREQ=DAILY',
    `SUMMARY:${title}`, `DESCRIPTION:${text}\\n${APP_URL}`, `URL:${APP_URL}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n') + '\r\n';
}

export function openReminder(onDone) {
  const r = reminder() || { time: '20:00', days: 'taeglich' };
  let days = r.days;
  const { sheet, close } = openSheet(`
    <div class="sheet-h"><h3>${t('Erinnerung')}</h3><button class="icon-btn" data-close aria-label="${t('Schließen')}">${ICON.close}</button></div>
    <p class="hint" style="margin:0 0 16px">${t('Dein Handy erinnert dich jeden Tag zur gewählten Zeit an deine Ziele – auch wenn die App geschlossen ist.')}</p>
    <div class="field"><label>${t('Uhrzeit')}</label><input class="inp" id="r-time" type="time" value="${r.time}"></div>
    <div class="field"><label>${t('Wann?')}</label>
      <div class="seg"><button data-days="taeglich" class="${days === 'taeglich' ? 'on' : ''}">${t('Jeden Tag')}</button><button data-days="werktags" class="${days === 'werktags' ? 'on' : ''}">${t('Nur Mo – Fr')}</button></div>
    </div>
    <div class="card remind-preview"><span class="si">${ICON.bell}</span><div><b>${t('Ziel bedeuten – Schau auf deine Ziele')}</b><small>${t('Was steht heute noch offen? Ein kleiner Schritt reicht.')}</small></div></div>
    <button class="btn with-icon" data-save-r>${ICON.calAdd}<span>${t('In Handy-Kalender eintragen')}</span></button>
    <p class="hint">${t('Danach im Kalender auf „Hinzufügen“ tippen. Zum Ändern: den Termin „Ziel bedeuten“ im Kalender löschen und hier neu eintragen.')}</p>
    ${reminder() ? `<button class="btn ghost" data-off-r style="margin-top:10px">${t('Erinnerung in der App ausschalten')}</button>` : ''}
  `, { onClose: onDone });
  sheet.querySelector('[data-close]').onclick = close;
  sheet.querySelectorAll('[data-days]').forEach(b => b.onclick = () => {
    days = b.dataset.days;
    sheet.querySelectorAll('[data-days]').forEach(x => x.classList.toggle('on', x === b));
  });
  sheet.querySelector('[data-save-r]').onclick = () => {
    const time = sheet.querySelector('#r-time').value || '20:00';
    db.ui.reminder = { time, days };
    db.ui.remindSeen = null;
    save();
    shareIcs(icsReminder(db.ui.reminder), 'ziel-bedeuten-erinnerung.ics', t('Erinnerung'));
    close();
  };
  sheet.querySelector('[data-off-r]')?.addEventListener('click', () => {
    db.ui.reminder = null; save(); close();
    toast(t('Erinnerung ausgeschaltet'), t('Den Termin im Handy-Kalender bitte dort löschen.'));
  });
}
