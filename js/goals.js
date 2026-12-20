import { db, save, uid, todayIso, fmtShort, fmtLong, daysUntil, num, HORIZONS, deadlineFor } from './store.js';
import { esc, ICON, GOAL_ICONS, tile, openSheet, toast, confirmSheet, haptic } from './ui.js';
import { quoteOfDay, randomQuote } from './quotes.js';
import { t, lang, quote } from './i18n.js';
import { logDone, streak, openStats } from './stats.js';
import { attachJelly } from './jelly.js';
import { reminderDue, dismissReminder, openReminder } from './remind.js';

let quoteOffset = 0;
const hName = h => t((HORIZONS.find(x => x[0] === h) || HORIZONS[3])[2]);
const segName = h => t({ tag: 'Tag', woche: 'Woche', monat: 'Monat', jahr: 'Jahr', leben: 'Leben' }[h]);
const hPlural = h => t({ tag: 'Tagesziele', woche: 'Wochenziele', monat: 'Monatsziele', jahr: 'Jahresziele', leben: 'Lebensziele' }[h] || 'Lebensziele');

export function progress(g) {
  if (g.kind === 'zahl' && g.target > 0) return Math.max(0, Math.min(1, (g.current || 0) / g.target));
  if (g.kind === 'schritte' && g.steps?.length) return g.steps.filter(s => s.done).length / g.steps.length;
  return g.done ? 1 : 0;
}
const REPEAT_NAME = { tag: 'täglich', woche: 'wöchentlich', monat: 'monatlich', jahr: 'jährlich' };
const REPEAT_BTN = { tag: 'Jeden Tag', woche: 'Jede Woche', monat: 'Jeden Monat', jahr: 'Jedes Jahr' };

// Wiederkehrende Ziele: Ist der Zeitraum vorbei, kommt das Ziel frisch und offen zurück.
export function rollRecurring() {
  const today = todayIso();
  let changed = false;
  db.goals.forEach(g => {
    if (!g.repeat || !g.deadline || g.horizon === 'leben' || g.deadline >= today) return;
    g.done = false; g.doneAt = null;
    if (g.kind === 'zahl') g.current = 0;
    if (g.kind === 'schritte') (g.steps || []).forEach(s => { s.done = false; });
    g.deadline = deadlineFor(g.horizon);
    changed = true;
  });
  if (changed) save();
}

// Vorschlag für den Schnell-Knopf: etwa ein Zwanzigstel des Ziels, auf eine runde Zahl
function niceStep(target) {
  const raw = (Number(target) || 0) / 20;
  if (raw <= 1) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
}
const quickStep = g => Number(g.quick) > 0 ? Number(g.quick) : niceStep(g.target);

// Kurzes Wackeln wie Wackelpudding
export function jelly(el) {
  if (!el) return;
  el.classList.remove('jelly'); void el.offsetWidth; el.classList.add('jelly');
  clearTimeout(el._jt); el._jt = setTimeout(() => el.classList.remove('jelly'), 750);
}

const hasBar = g => (g.kind === 'zahl' && g.target > 0) || (g.kind === 'schritte' && g.steps?.length);

// Welche Ziele gehören in welchen Reiter? Erledigte aus vergangenen Zeiträumen verschwinden,
// offene aus vergangenen Zeiträumen bleiben sichtbar (als „überfällig“).
function inHorizon(g, h) {
  if ((g.horizon || 'leben') !== h) return false;
  if (!g.deadline || h === 'leben') return true;
  return g.deadline >= todayIso() || !g.done;
}

function lateText(g) {
  if (!g.deadline || g.done || g.horizon === 'leben') return '';
  const d = daysUntil(g.deadline);
  if (d >= 0) return '';
  return `<span class="late">${d === -1 ? t('seit gestern offen') : t('seit {n} Tagen offen', { n: -d })}</span>`;
}

function metaText(g) {
  if (g.done) return g.doneAt ? t('Erreicht am {d}', { d: fmtShort(g.doneAt) }) : t('Erreicht');
  const parts = [];
  if (g.from) parts.push(t('von {n}', { n: esc(g.from) }));
  if (g.kind === 'zahl' && g.target > 0) {
    const rest = g.target - (g.current || 0);
    parts.push(rest > 0 ? t('Noch {n} {u}', { n: num(rest), u: esc(g.unit || '') }).trim() : t('Wert erreicht – abhaken'));
  } else if (g.kind === 'schritte' && g.steps?.length) {
    parts.push(t('{a} von {b} Schritten', { a: g.steps.filter(s => s.done).length, b: g.steps.length }));
  }
  const late = lateText(g);
  if (late) parts.push(late);
  else if (g.horizon === 'woche' && g.deadline) parts.push(t('bis {d}', { d: fmtLong(g.deadline).split(',')[0] }));
  else if ((g.horizon === 'monat' || g.horizon === 'jahr') && g.deadline) parts.push(t('noch {n} Tage', { n: Math.max(0, daysUntil(g.deadline)) + 1 }));
  if (g.repeat && g.horizon !== 'leben') parts.push(t(REPEAT_NAME[g.horizon]));
  if (!parts.length) parts.push(g.note ? esc(g.note.split('\n')[0]) : hName(g.horizon));
  return parts.join(' · ');
}

export function renderGoals(el) {
  rollRecurring();
  const h = db.ui.horizon || 'tag';
  const st = streak();
  const all = db.goals.filter(g => inHorizon(g, h));
  const open = all.filter(g => !g.done);
  const done = all.filter(g => g.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));
  const total = all.length;
  const pct = total ? Math.round(done.length / total * 100) : 0;
  const next = open[0];
  const [q, author] = quoteOfDay(quoteOffset);
  const counts = Object.fromEntries(HORIZONS.map(([k]) => [k, db.goals.filter(g => inHorizon(g, k) && !g.done).length]));
  const label = t({ tag: 'heute', woche: 'diese Woche', monat: 'diesen Monat', jahr: 'dieses Jahr', leben: 'im Leben' }[h]);

  const todayOpen = db.goals.filter(g => inHorizon(g, 'tag') && !g.done).length;
  el.innerHTML = `
    <header class="head">
      <div><h1>${t('Meine Ziele')}</h1><p>${fmtLong(todayIso())}</p></div>
      <div class="head-actions">
        <button class="streak ${st ? 'hot' : ''}" id="streak" aria-label="${t('Statistik')}">${ICON.flame}<b>${st}</b></button>
        <button class="icon-btn" id="family" aria-label="${t('Familie')}">${ICON.people}</button>
      </div>
    </header>

    ${todayOpen && reminderDue() ? `<div class="card remind-banner"><span class="si">${ICON.bell}</span><div><b>${todayOpen === 1 ? t('Noch 1 Tagesziel offen') : t('Noch {n} Tagesziele offen', { n: todayOpen })}</b><small>${t('Ein kleiner Schritt reicht für heute.')}</small></div><button class="icon-btn" data-remind-x aria-label="${t('Schließen')}">${ICON.close}</button></div>` : ''}

    <div class="seg horizons">
      ${HORIZONS.map(([k, short]) => `<button class="${h === k ? 'on' : ''}" data-h="${k}">${t(short)}${counts[k] ? `<small>${counts[k]}</small>` : ''}</button>`).join('')}
    </div>

    <section class="hero">
      <div class="hero-top">
        <div class="ring" data-p="${pct}">
          <svg viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="52"/><circle class="ring-fg" cx="60" cy="60" r="52" pathLength="100"/></svg>
          <div class="ring-c"><b>${done.length}<span>/${total}</span></b><small>${t('Erreicht')}</small></div>
        </div>
        <div class="next">
          <div class="label">${t('Nächstes Ziel')}</div>
          <div class="big"><span class="t">${next ? esc(next.title) : total ? t('Alles geschafft') : t('Noch frei')}</span></div>
          <div class="sub">${next ? hName(next.horizon) : total ? t('Stark gemacht') : t('Tippe auf + für ein Ziel')}</div>
        </div>
      </div>
      <div class="hero-foot"><span>${open.length ? t('Noch {n} offen {l}', { n: open.length, l: label }) : total ? t('Alles erreicht {l}', { l: label }) : t('Keine Ziele {l}', { l: label })}</span><span>${pct} %</span></div>
    </section>

    <button class="card quote" id="quote">
      <span class="qi">${ICON.quote}</span>
      <span><q>${esc(q)}</q><small>${author ? esc(author) : t('Tippen für den nächsten Spruch')}</small></span>
    </button>

    <div class="section"><h2>${t('Checkliste')}</h2><span class="section-sub">${hPlural(h)}</span></div>
    <div class="list" id="goal-list">
      ${open.map(g => goalCard(g, next && g.id === next.id)).join('')}
      ${!open.length ? emptyState(h, total) : ''}
    </div>
    ${open.length > 1 ? `<div class="sort-hint">${t('Ziel an den Punkten links festhalten und hoch- oder runterschieben.')}</div>` : ''}
    ${done.length ? `<div class="section small"><h2>${t('Erledigt')}</h2><span class="section-sub">${done.length}</span></div>
      <div class="list">${done.map(g => goalCard(g, false)).join('')}</div>` : ''}`;

  el.querySelector('#quote').onclick = () => { quoteOffset++; renderGoals(el); };
  el.querySelector('#family').onclick = () => openFamily(() => renderGoals(el));
  el.querySelector('[data-remind-x]')?.addEventListener('click', () => { dismissReminder(); renderGoals(el); });
  el.querySelector('#streak').onclick = () => openStats(() => renderGoals(el));
  el.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { db.ui.horizon = b.dataset.h; save(); renderGoals(el); });
  el.querySelectorAll('[data-goal]').forEach(c => {
    c.addEventListener('pointerup', e => { if (!e.target.closest('[data-check],[data-quick],[data-grip]') && !sorting) jelly(c); });
    c.onclick = e => {
      if (e.target.closest('[data-check],[data-quick],[data-grip]') || justSorted) return;
      const g = db.goals.find(x => x.id === c.dataset.goal);
      setTimeout(() => editGoal(g, () => renderGoals(el)), document.documentElement.classList.contains('no-motion') ? 0 : 160);
    };
  });
  el.querySelectorAll('[data-quick]').forEach(b => b.onclick = () => {
    const g = db.goals.find(x => x.id === b.dataset.quick);
    const card = b.closest('.goal');
    g.current = Math.round(((Number(g.current) || 0) + quickStep(g)) * 100) / 100;
    save(); haptic(); jelly(card);
    card.querySelector('.meta').innerHTML = metaText(g);
    const bar = card.querySelector('.bar i');
    if (bar) bar.style.width = Math.round(progress(g) * 100) + '%';
    if (g.current >= g.target) {
      setDone(g, true);
      card.querySelector('[data-check]').classList.add('on', 'draw');
      card.classList.add('completing');
      setTimeout(() => renderGoals(el), 900);
    }
  });
  enableSort(el.querySelector('#goal-list'), () => renderGoals(el));
  el.querySelectorAll('[data-check]').forEach(b => b.onclick = () => {
    const g = db.goals.find(x => x.id === b.dataset.check);
    const card = b.closest('.goal');
    setDone(g, !g.done);
    if (g.done) {
      b.classList.add('on', 'draw');
      card.classList.add('completing');
      jelly(card);
      setTimeout(() => renderGoals(el), 650);
    } else renderGoals(el);
  });
  el.querySelectorAll('.goal.blob').forEach((c, i) => attachJelly(c, i * 2.3 + 1));
  requestAnimationFrame(() => requestAnimationFrame(() => { el.querySelectorAll('.bar i[data-w]').forEach(i => { i.style.width = i.dataset.w; }); el.querySelectorAll('.ring[data-p] .ring-fg').forEach(c => { c.style.strokeDashoffset = 100 - c.closest('.ring').dataset.p; }); }));
}

const GRIP = '<svg viewBox="0 0 12 20" width="12" height="20" fill="currentColor"><circle cx="3" cy="4" r="1.6"/><circle cx="9" cy="4" r="1.6"/><circle cx="3" cy="10" r="1.6"/><circle cx="9" cy="10" r="1.6"/><circle cx="3" cy="16" r="1.6"/><circle cx="9" cy="16" r="1.6"/></svg>';

function goalCard(g, focus) {
  return `
    <div class="card goal ${g.done ? 'done' : 'blob'} ${focus ? 'focus' : ''}" data-goal="${g.id}" role="button">
      ${g.done ? '' : `<span class="grip" data-grip aria-label="${t('Verschieben')}">${GRIP}</span>`}
      ${tile(g.icon)}
      <div class="body">
        <div class="title">${esc(g.title)}</div>
        <div class="meta">${metaText(g)}</div>
        ${hasBar(g) && !g.done ? `<div class="bar-row"><div class="bar sm"><i data-w="${Math.round(progress(g) * 100)}%"></i></div>${g.kind === 'zahl' ? `<button class="quick" data-quick="${g.id}">+${num(quickStep(g))}${g.unit ? ' ' + esc(g.unit) : ''}</button>` : ''}</div>` : ''}
      </div>
      <button class="check ${g.done ? 'on' : ''}" data-check="${g.id}" aria-label="${t('Abhaken')}">${ICON.check}</button>
    </div>`;
}

function emptyState(h, total) {
  if (total) return `<div class="card empty"><b>${t('Alles erledigt')}</b>${t('Für {x} ist alles abgehakt.', { x: t({ tag: 'heute', woche: 'diese Woche', monat: 'diesen Monat', jahr: 'dieses Jahr', leben: 'dein Leben' }[h]) })}</div>`;
  return `<div class="card empty"><b>${t('Noch keine ' + { tag: 'Tagesziele', woche: 'Wochenziele', monat: 'Monatsziele', jahr: 'Jahresziele', leben: 'Lebensziele' }[h])}</b>${t('Tippe unten auf das Plus.')}<br><span class="tip-inline">${t('Tipp: Fang mit dem schwersten Ziel an – danach wird es immer leichter.')}</span></div>`;
}

export function setDone(g, done) {
  logDone(g, done, g.doneAt);
  g.done = done;
  g.doneAt = done ? todayIso() : null;
  save();
  if (done) {
    haptic();
    const [q, a] = randomQuote();
    toast(t('Ziel erreicht'), `${quote(q)}${a ? ' – ' + a : ''}`, 3800);
  }
}

export function newGoal(onDone) { editGoal(null, onDone); }

export function editGoal(goal, onDone) {
  const isNew = !goal;
  const d = goal ? structuredClone(goal) : { id: uid(), title: '', icon: 'target', horizon: db.ui.horizon || 'tag', kind: 'einfach', target: '', current: '', unit: '€', steps: [], deadline: null, note: '', done: false, createdAt: Date.now() };
  if (!d.steps) d.steps = [];
  if (!d.horizon) d.horizon = 'leben';
  const origHorizon = d.horizon;

  const { sheet, close } = openSheet(`<div id="goal-form"></div>`, { onClose: onDone });
  const root = sheet.querySelector('#goal-form');

  const draw = () => {
    root.innerHTML = `
      <div class="sheet-h"><h3>${isNew ? t('Neues Ziel') : t('Ziel bearbeiten')}</h3><button class="icon-btn" data-x aria-label="${t('Schließen')}">${ICON.close}</button></div>
      <div class="field"><label>${t('Was ist dein Ziel?')}</label><input class="inp" id="g-title" maxlength="80" placeholder="${t('z. B. 1.000 € sparen')}" value="${esc(d.title)}"></div>
      <div class="field"><label>${t('Bis wann?')}</label>
        <div class="seg">${HORIZONS.map(([k]) => `<button class="${d.horizon === k ? 'on' : ''}" data-hz="${k}">${segName(k)}</button>`).join('')}</div>
        <div class="hint">${t({ tag: 'Ein Tagesziel – bis heute Abend.', woche: 'Ein Wochenziel – bis Sonntag.', monat: 'Ein Monatsziel – bis Monatsende.', jahr: 'Ein Jahresziel – bis Silvester.', leben: 'Ein Lebensziel – ohne Frist, in deinem Tempo.' }[d.horizon])}</div>
      </div>
      ${d.horizon !== 'leben' ? `<div class="field"><label>${t('Wiederholen')}</label>
        <div class="seg"><button class="${d.repeat ? '' : 'on'}" data-rep="0">${t('Einmalig')}</button><button class="${d.repeat ? 'on' : ''}" data-rep="1">${t(REPEAT_BTN[d.horizon])}</button></div>
        <div class="hint">${d.repeat ? t('Das Ziel kommt nach Ablauf automatisch wieder – frisch und offen.') : t('Das Ziel gilt nur dieses eine Mal.')}</div>
      </div>` : ''}
      <div class="field"><label>${t('Symbol')}</label><div class="icons">${Object.keys(GOAL_ICONS).map(k => `<button class="${k === d.icon ? 'on' : ''}" data-icon="${k}" aria-label="${k}">${tile(k, 44)}</button>`).join('')}</div></div>
      <div class="field"><label>${t('Art')}</label>
        <div class="seg">${[['einfach', 'Abhaken'], ['zahl', 'Mit Zahl'], ['schritte', 'Mit Schritten']].map(([k, label]) => `<button class="${d.kind === k ? 'on' : ''}" data-kind="${k}">${t(label)}</button>`).join('')}</div>
      </div>
      ${d.kind === 'zahl' ? `
        <div class="field row">
          <div><label>${t('Zielwert')}</label><input class="inp" id="g-target" type="number" inputmode="decimal" min="0" placeholder="1300" value="${esc(d.target)}"></div>
          <div><label>${t('Einheit')}</label><input class="inp" id="g-unit" maxlength="12" placeholder="€" value="${esc(d.unit)}"></div>
        </div>
        <div class="field"><label>${t('Aktueller Stand')}</label>
          <div class="stepper"><button data-add="-1">−</button><input class="inp" id="g-current" type="number" inputmode="decimal" placeholder="0" value="${esc(d.current)}"><button data-add="1">+</button></div>
        </div>
        <div class="field"><label>${t('Schnell-Knopf auf der Karte')}</label><input class="inp" id="g-quick" type="number" inputmode="decimal" min="0" placeholder="${num(niceStep(d.target))}" value="${esc(d.quick || '')}">
          <div class="hint">${t('So viel kommt mit einem Tipp auf den Plus-Knopf der Karte dazu. Leer lassen = automatisch.')}</div></div>` : ''}
      ${d.kind === 'schritte' ? `
        <div class="field"><label>${t('Schritte')}</label>
          <div class="steps">${d.steps.map((s, i) => `<div class="step ${s.done ? 'done' : ''}"><button class="check ${s.done ? 'on' : ''}" data-step="${i}">${ICON.check}</button><span>${esc(s.text)}</span><button class="x" data-del-step="${i}" aria-label="${t('Entfernen')}">${ICON.close}</button></div>`).join('')}</div>
          <div class="add-step"><input class="inp" id="g-step" maxlength="80" placeholder="${t('Neuer Schritt')}"><button data-add-step aria-label="${t('Schritt hinzufügen')}">${ICON.plus}</button></div>
        </div>` : ''}
      <div class="field"><label>${t('Notiz (freiwillig)')}</label><textarea class="inp" id="g-note" maxlength="500" placeholder="${t('Warum ist es dir wichtig?')}">${esc(d.note)}</textarea></div>
      <div class="btns">
        <button class="btn" data-save>${isNew ? t('Ziel speichern') : t('Änderungen speichern')}</button>
        ${!isNew ? `<button class="btn ghost" data-toggle>${d.done ? t('Wieder als offen markieren') : t('Als erreicht abhaken')}</button><button class="btn danger" data-delete>${t('Ziel löschen')}</button>` : ''}
      </div>`;
    bind();
  };

  const read = () => {
    const v = id => root.querySelector('#' + id)?.value;
    d.title = (v('g-title') ?? d.title).trim();
    d.note = v('g-note') ?? d.note;
    if (d.kind === 'zahl') {
      d.target = v('g-target') ?? d.target;
      d.unit = v('g-unit') ?? d.unit;
      d.current = v('g-current') ?? d.current;
      d.quick = v('g-quick') ?? d.quick;
    }
  };

  const bind = () => {
    const on = (sel, fn) => root.querySelectorAll(sel).forEach(b => b.onclick = e => { e.preventDefault(); read(); fn(b); });
    on('[data-x]', () => close());
    on('[data-icon]', b => { d.icon = b.dataset.icon; root.querySelectorAll('[data-icon]').forEach(x => x.classList.toggle('on', x === b)); });
    on('[data-hz]', b => { d.horizon = b.dataset.hz; draw(); });
    on('[data-kind]', b => { d.kind = b.dataset.kind; draw(); });
    on('[data-rep]', b => { d.repeat = b.dataset.rep === '1'; draw(); });
    on('[data-add]', b => { d.current = String(Math.max(0, (parseFloat(d.current) || 0) + Number(b.dataset.add))); root.querySelector('#g-current').value = d.current; });
    on('[data-step]', b => { const s = d.steps[b.dataset.step]; s.done = !s.done; draw(); });
    on('[data-del-step]', b => { d.steps.splice(Number(b.dataset.delStep), 1); draw(); });
    const addStep = () => {
      const t = root.querySelector('#g-step').value.trim();
      if (!t) return;
      d.steps.push({ id: uid(), text: t, done: false });
      draw();
      root.querySelector('#g-step').focus();
    };
    on('[data-add-step]', addStep);
    root.querySelector('#g-step')?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); read(); addStep(); } });
    on('[data-save]', () => {
      if (!d.title) { toast(t('Bitte gib deinem Ziel einen Namen')); root.querySelector('#g-title').focus(); return; }
      if (isNew || d.horizon !== origHorizon || !d.deadline) d.deadline = deadlineFor(d.horizon);
      const g = normalize(d);
      const reached = !g.done && ((g.kind === 'zahl' && g.target > 0 && g.current >= g.target) || (g.kind === 'schritte' && g.steps.length && g.steps.every(s => s.done)));
      if (isNew) db.goals.push(g); else Object.assign(goal, g);
      db.ui.horizon = g.horizon;
      save();
      close();
      if (reached && !goal?.done) setDone(isNew ? g : goal, true);
      else toast(isNew ? t('Ziel gespeichert') : t('Gespeichert'));
    });
    on('[data-toggle]', () => { Object.assign(goal, normalize(d)); save(); close(); setDone(goal, !goal.done); onDone?.(); });
    on('[data-delete]', async () => {
      if (await confirmSheet(t('{x} wirklich löschen?', { x: quote(goal.title) }))) {
        db.goals = db.goals.filter(x => x.id !== goal.id); save(); toast(t('Ziel gelöscht')); onDone?.();
      }
    });
  };

  draw();
  if (isNew) setTimeout(() => root.querySelector('#g-title')?.focus(), 350);
}

function normalize(d) {
  return {
    ...d,
    title: d.title.trim(),
    target: d.kind === 'zahl' ? Math.max(0, parseFloat(d.target) || 0) : 0,
    current: d.kind === 'zahl' ? Math.max(0, parseFloat(d.current) || 0) : 0,
    unit: (d.unit || '').trim(),
    quick: d.kind === 'zahl' ? Math.max(0, parseFloat(d.quick) || 0) : 0,
    repeat: d.horizon !== 'leben' && !!d.repeat,
    steps: d.steps || [],
    note: (d.note || '').trim(),
  };
}

// ---------- Familie: Ziele schicken & empfangen ----------
// Ein Ziel wird als Link/Code verschickt (z. B. per WhatsApp). Kein Konto, kein Server nötig.
const enc = obj => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
const appUrl = () => location.origin + location.pathname;

export function parseShared(text) {
  const m = String(text || '').match(/ziel=([A-Za-z0-9_-]{8,})/);
  if (!m) return null;
  try {
    const o = dec(m[1]);
    if (!o.t) return null;
    return { title: String(o.t).slice(0, 80), horizon: HORIZONS.some(x => x[0] === o.h) ? o.h : 'tag', icon: GOAL_ICONS[o.i] ? o.i : 'target', from: String(o.f || '').slice(0, 30), note: String(o.n || '').slice(0, 300) };
  } catch { return null; }
}

export function acceptShared(s, onDone) {
  const { sheet, close } = openSheet(`
    <div class="sheet-h"><h3>${s.from ? t('{n} hat dir ein Ziel geschickt', { n: esc(s.from) }) : t('Neues Ziel erhalten')}</h3></div>
    <div class="card goal" style="margin-bottom:14px">${tile(s.icon)}<div class="body"><div class="title">${esc(s.title)}</div><div class="meta">${hName(s.horizon)}${s.note ? ' · ' + esc(s.note) : ''}</div></div></div>
    <div class="btns"><button class="btn" data-yes>${t('Zu meinen Zielen hinzufügen')}</button><button class="btn ghost" data-close>${t('Nicht jetzt')}</button></div>`, { onClose: onDone });
  sheet.querySelector('[data-yes]').onclick = () => {
    db.goals.push({ id: uid(), title: s.title, icon: s.icon, horizon: s.horizon, kind: 'einfach', target: 0, current: 0, unit: '', steps: [], deadline: deadlineFor(s.horizon), note: s.note, from: s.from, done: false, createdAt: Date.now() });
    db.ui.horizon = s.horizon; db.ui.tab = 'ziele';
    save(); close(); toast(t('Ziel hinzugefügt'), s.from ? t('von {n}', { n: s.from }) : '');
  };
}

function openFamily(onDone) {
  const { sheet, close } = openSheet(`
    <div class="sheet-h"><h3>${t('Familie')}</h3><button class="icon-btn" data-close aria-label="${t('Schließen')}">${ICON.close}</button></div>
    <p class="hint" style="margin:-6px 0 16px;font-size:14px">${t('Schick jemandem ein Ziel – zum Beispiel ein Tagesziel für dein Kind. Es kommt als Nachricht an und wird mit einem Tippen übernommen.')}</p>
    <button class="card settings-item" data-send><span class="si">${ICON.send}</span><div><b>${t('Ziel verschicken')}</b><small>${t('Per WhatsApp, SMS oder Mail')}</small></div></button>
    <button class="card settings-item" data-receive><span class="si">${ICON.inbox}</span><div><b>${t('Erhaltenes Ziel einfügen')}</b><small>${t('Nachricht kopieren und hier einfügen')}</small></div></button>`, { onClose: onDone });
  sheet.querySelector('[data-send]').onclick = () => { close(); sendGoal(onDone); };
  sheet.querySelector('[data-receive]').onclick = () => { close(); receiveGoal(onDone); };
}

function sendGoal(onDone) {
  const d = { title: '', horizon: 'tag', icon: 'target', note: '' };
  const { sheet, close } = openSheet(`
    <div class="sheet-h"><h3>${t('Ziel verschicken')}</h3><button class="icon-btn" data-close aria-label="${t('Schließen')}">${ICON.close}</button></div>
    <div class="field"><label>${t('Dein Name')}</label><input class="inp" id="s-from" maxlength="30" placeholder="${t('z. B. Mama')}" value="${esc(db.ui.name || '')}"></div>
    <div class="field"><label>${t('Welches Ziel?')}</label><input class="inp" id="s-title" maxlength="80" placeholder="${t('z. B. Zimmer aufräumen')}"></div>
    <div class="field"><label>${t('Bis wann?')}</label><div class="seg">${HORIZONS.map(([k]) => `<button class="${k === 'tag' ? 'on' : ''}" data-hz="${k}">${segName(k)}</button>`).join('')}</div></div>
    <div class="field"><label>${t('Notiz (freiwillig)')}</label><input class="inp" id="s-note" maxlength="120" placeholder="${t('z. B. Du schaffst das!')}"></div>
    <button class="btn" data-share>${t('Verschicken')}</button>`, { onClose: onDone });
  sheet.querySelectorAll('[data-hz]').forEach(b => b.onclick = () => { d.horizon = b.dataset.hz; sheet.querySelectorAll('[data-hz]').forEach(x => x.classList.toggle('on', x === b)); });
  sheet.querySelector('[data-share]').onclick = async () => {
    const from = sheet.querySelector('#s-from').value.trim();
    const title = sheet.querySelector('#s-title').value.trim();
    if (!title) { toast(t('Bitte schreib ein Ziel rein')); return; }
    db.ui.name = from; save();
    const link = `${appUrl()}#ziel=${enc({ t: title, h: d.horizon, i: d.icon, f: from, n: sheet.querySelector('#s-note').value.trim() })}`;
    const hn = lang === 'en' ? hName(d.horizon).toLowerCase() : hName(d.horizon);
    const text = t('{f} hat dir ein {h} geschickt: {t}\n\nÖffne den Link oder kopiere diese Nachricht und füge sie in „Ziel bedeuten“ unter Familie ein:\n{l}', { f: from || t('Jemand'), h: hn, t: quote(title), l: link });
    try {
      if (navigator.share) { await navigator.share({ text }); close(); toast(t('Ziel verschickt')); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast(t('Nachricht kopiert'), t('Jetzt in WhatsApp einfügen und senden.')); close(); } catch { toast(t('Teilen nicht möglich')); }
  };
  setTimeout(() => sheet.querySelector(db.ui.name ? '#s-title' : '#s-from')?.focus(), 350);
}

function receiveGoal(onDone) {
  const { sheet, close } = openSheet(`
    <div class="sheet-h"><h3>${t('Ziel einfügen')}</h3><button class="icon-btn" data-close aria-label="${t('Schließen')}">${ICON.close}</button></div>
    <div class="field"><label>${t('Erhaltene Nachricht')}</label><textarea class="inp" id="r-text" placeholder="${t('Nachricht hier einfügen (lange drücken → Einfügen)')}"></textarea></div>
    <div class="btns"><button class="btn" data-ok>${t('Ziel übernehmen')}</button></div>`, { onClose: onDone });
  sheet.querySelector('[data-ok]').onclick = () => {
    const s = parseShared(sheet.querySelector('#r-text').value);
    if (!s) { toast(t('Kein Ziel gefunden'), t('Bitte die ganze Nachricht einfügen.')); return; }
    close(); acceptShared(s, onDone);
  };
}

// ---------- Sortieren: Ziel gedrückt halten und ziehen ----------
let sorting = false, justSorted = false;
document.addEventListener('touchmove', e => { if (sorting) e.preventDefault(); }, { passive: false });

function enableSort(list, onDone) {
  if (!list) return;
  const cards = () => [...list.querySelectorAll('.goal')];
  list.querySelectorAll('.goal').forEach(card => {
    // Am Griff: sofort ziehen, ohne langes Drücken
    card.querySelector('[data-grip]')?.addEventListener('pointerdown', e => {
      if (e.button || cards().length < 2) return;
      e.preventDefault(); e.stopPropagation();
      start(card, e.clientY, e.pointerId);
    });
    card.addEventListener('pointerdown', e => {
      if (e.target.closest('[data-grip]')) return;
      if (e.button || e.target.closest('[data-check],[data-quick]') || cards().length < 2) return;
      const sx = e.clientX, sy = e.clientY, pid = e.pointerId;
      let timer = null;
      const off = () => { clearTimeout(timer); card.removeEventListener('pointermove', move0); card.removeEventListener('pointerup', off); card.removeEventListener('pointercancel', off); };
      const move0 = ev => { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) off(); };
      card.addEventListener('pointermove', move0); card.addEventListener('pointerup', off); card.addEventListener('pointercancel', off);
      timer = setTimeout(() => { off(); start(card, sy, pid); }, 380);
    });
  });

  function start(card, startY, pid) {
    const all = cards();
    const from = all.indexOf(card);
    const rects = all.map(c => c.getBoundingClientRect());
    const gap = rects.length > 1 ? rects[1].top - rects[0].bottom : 10;
    const step = rects[from].height + gap;
    let to = from;
    sorting = true;
    list.classList.add('sorting');
    card.classList.add('lifted');
    haptic();
    try { card.setPointerCapture(pid); } catch { /* egal */ }
    const centerFrom = rects[from].top + rects[from].height / 2;

    const move = ev => {
      if (ev.pointerId !== pid) return;
      const dy = ev.clientY - startY;
      card.style.transform = `translateY(${dy}px) scale(1.03)`;
      const c = centerFrom + dy;
      to = 0;
      all.forEach((o, i) => { if (i !== from && rects[i].top + rects[i].height / 2 < c) to++; });
      all.forEach((o, i) => {
        if (o === card) return;
        let shift = 0;
        if (from < to && i > from && i <= to) shift = -step;
        if (from > to && i >= to && i < from) shift = step;
        o.style.transform = shift ? `translateY(${shift}px)` : '';
      });
      // am Rand mitscrollen
      if (ev.clientY < 90) scrollBy(0, -10); else if (ev.clientY > innerHeight - 130) scrollBy(0, 10);
    };
    const end = () => {
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerup', end);
      card.removeEventListener('pointercancel', end);
      sorting = false;
      justSorted = true; setTimeout(() => { justSorted = false; }, 350);
      if (to !== from) {
        const ids = all.map(c => c.dataset.goal);
        const [moved] = ids.splice(from, 1);
        ids.splice(to, 0, moved);
        // Ziele an ihren bisherigen Plätzen in der Gesamtliste neu anordnen
        const slots = ids.map(id => db.goals.findIndex(g => g.id === id)).sort((a, b) => a - b);
        const objs = ids.map(id => db.goals.find(g => g.id === id));
        slots.forEach((slot, i) => { db.goals[slot] = objs[i]; });
        save();
      }
      onDone();
    };
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
  }
}
