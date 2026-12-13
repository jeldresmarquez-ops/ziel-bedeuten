import { db, save, uid, iso, todayIso, fmtShort, daysUntil, num } from './store.js';
import { esc, ICON, openSheet, closeSheet, toast, confetti, confirmSheet } from './ui.js';
import { quoteOfDay, randomQuote, CELEBRATE } from './quotes.js';

const EMOJIS = ['🎯', '🌱', '🚀', '⭐', '💎', '🔥', '🏆', '👑', '💰', '💪', '📚', '🏃', '🧘', '✈️', '🏠', '🚗', '❤️', '🎓', '💼', '🍎', '🎨', '🎵', '🌍', '🕌', '🛍️', '📱', '😴', '💧'];
let quoteOffset = 0;

export function progress(g) {
  if (g.kind === 'zahl' && g.target > 0) return Math.max(0, Math.min(1, (g.current || 0) / g.target));
  if (g.kind === 'schritte' && g.steps?.length) return g.steps.filter(s => s.done).length / g.steps.length;
  return g.done ? 1 : 0;
}
const hasBar = g => (g.kind === 'zahl' && g.target > 0) || (g.kind === 'schritte' && g.steps?.length);

function deadlineText(g) {
  if (!g.deadline) return '';
  const d = daysUntil(g.deadline);
  if (d < 0) return `<span class="late">${-d === 1 ? 'seit gestern' : `seit ${-d} Tagen`} überfällig</span>`;
  if (d === 0) return 'heute fällig ⏰';
  if (d === 1) return 'bis morgen';
  return `bis ${fmtShort(g.deadline).slice(0, 6)} · noch ${d} Tage`;
}

function metaText(g) {
  if (g.done) return `Erreicht${g.doneAt ? ' am ' + fmtShort(g.doneAt) : ''} 🎉`;
  const parts = [];
  if (g.kind === 'zahl' && g.target > 0) {
    const rest = g.target - (g.current || 0);
    parts.push(rest > 0 ? `Noch ${num(rest)} ${esc(g.unit || '')} 💪` : 'Wert erreicht – abhaken! 🎉');
  } else if (g.kind === 'schritte' && g.steps?.length) {
    parts.push(`${g.steps.filter(s => s.done).length} von ${g.steps.length} Schritten`);
  }
  const dl = deadlineText(g);
  if (dl) parts.push(dl);
  if (!parts.length) parts.push(g.note ? esc(g.note.split('\n')[0]) : 'Ohne Frist – in deinem Tempo');
  return parts.join(' · ');
}

const sortOpen = (a, b) => (a.deadline || '9999') < (b.deadline || '9999') ? -1 : (a.deadline || '9999') > (b.deadline || '9999') ? 1 : a.createdAt - b.createdAt;
const sortDone = (a, b) => (b.doneAt || '').localeCompare(a.doneAt || '');

export function renderGoals(el) {
  const open = db.goals.filter(g => !g.done).sort(sortOpen);
  const done = db.goals.filter(g => g.done).sort(sortDone);
  const total = db.goals.length;
  const pct = total ? Math.round(done.length / total * 100) : 0;
  const next = open[0];
  const [q, author] = quoteOfDay(quoteOffset);
  const f = db.ui.filter;
  const shown = f === 'offen' ? open : f === 'erreicht' ? done : [...open, ...done];

  let nextSub = 'Setz dir dein erstes Ziel ✨';
  if (next) nextSub = next.kind === 'zahl' && next.target > 0 ? `Noch ${num(next.target - (next.current || 0))} ${esc(next.unit || '')}` : (next.deadline ? deadlineText(next) : 'Ohne Frist');
  else if (total) nextSub = 'Alles erreicht – neues Ziel? 👑';

  el.innerHTML = `
    <header class="head">
      <div><h1><span class="em">🎯</span>Meine Ziele</h1><p>Schritt für Schritt zum Ziel ✨</p></div>
    </header>

    <section class="hero">
      <div class="hero-top">
        <div>
          <div class="label">Ziele erreicht</div>
          <div class="well"><b>${done.length}</b><span>/ ${total}</span></div>
        </div>
        <div class="next">
          <div class="label">Nächstes Ziel</div>
          <div class="big">${next ? `<span class="em">${next.emoji}</span><span class="t">${esc(next.title)}</span>` : '<span class="t">Leg los</span>'}</div>
          <div class="sub">${nextSub}</div>
        </div>
      </div>
      <div class="bar"><i data-w="${pct}%"></i></div>
      <div class="hero-foot"><span>${open.length ? `Noch ${open.length} ${open.length === 1 ? 'Ziel' : 'Ziele'} offen` : total ? 'Alle Ziele erreicht 🎉' : 'Noch keine Ziele'}</span><span>Gesamt: ${pct} %</span></div>
    </section>

    <button class="card quote" id="quote">
      <span class="em">💬</span>
      <span><q>${esc(q)}</q><small>${author ? '– ' + esc(author) + ' · ' : ''}Tippen für den nächsten Spruch</small></span>
    </button>

    <div class="section"><h2>✅ Checkliste</h2></div>
    <div class="chips">
      ${['offen', 'erreicht', 'alle'].map(k => `<button class="chip ${f === k ? 'on' : ''}" data-filter="${k}">${k[0].toUpperCase() + k.slice(1)} <small>${k === 'offen' ? open.length : k === 'erreicht' ? done.length : total}</small></button>`).join('')}
    </div>

    <div class="list">
      ${shown.length ? shown.map(g => `
        <div class="card goal ${g.done ? 'done' : ''} ${next && g.id === next.id && f !== 'erreicht' ? 'focus' : ''}" data-goal="${g.id}" role="button">
          <span class="em">${g.emoji}</span>
          <div class="body">
            <div class="title">${esc(g.title)}</div>
            <div class="meta">${metaText(g)}</div>
            ${hasBar(g) ? `<div class="bar sm"><i data-w="${Math.round(progress(g) * 100)}%"></i></div>` : ''}
          </div>
          <button class="check ${g.done ? 'on' : ''}" data-check="${g.id}" aria-label="Abhaken">${ICON.check}</button>
        </div>`).join('') : emptyState(f, total)}
    </div>`;

  el.querySelector('#quote').onclick = () => { quoteOffset++; renderGoals(el); };
  el.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { db.ui.filter = b.dataset.filter; save(); renderGoals(el); });
  el.querySelectorAll('[data-goal]').forEach(c => c.onclick = e => {
    if (e.target.closest('[data-check]')) return;
    editGoal(db.goals.find(g => g.id === c.dataset.goal), () => renderGoals(el));
  });
  el.querySelectorAll('[data-check]').forEach(b => b.onclick = () => {
    const g = db.goals.find(x => x.id === b.dataset.check);
    setDone(g, !g.done);
    renderGoals(el);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => el.querySelectorAll(".bar i[data-w]").forEach(i => { i.style.width = i.dataset.w; })));
}

function emptyState(f, total) {
  if (!total) return `<div class="card empty"><span class="em">🌱</span><b>Noch keine Ziele</b>Tippe unten auf <b style="display:inline;color:var(--accent)">+</b> und schreib dein erstes Ziel auf.</div>`;
  if (f === 'offen') return `<div class="card empty"><span class="em">👑</span><b>Alles erledigt!</b>Du hast alle Ziele erreicht. Zeit für ein neues?</div>`;
  return `<div class="card empty"><span class="em">🚀</span><b>Noch nichts abgehakt</b>Dein erster Haken kommt bestimmt!</div>`;
}

export function setDone(g, done) {
  g.done = done;
  g.doneAt = done ? todayIso() : null;
  save();
  if (done) {
    confetti();
    const [q, a] = randomQuote();
    toast(CELEBRATE[Math.floor(Math.random() * CELEBRATE.length)], `„${q}“${a ? ' – ' + a : ''}`, 4200);
  }
}

export function newGoal(onDone) { editGoal(null, onDone); }

export function editGoal(goal, onDone) {
  const isNew = !goal;
  const d = goal ? structuredClone(goal) : { id: uid(), title: '', emoji: '🎯', kind: 'einfach', target: '', current: '', unit: '€', steps: [], deadline: null, note: '', done: false, createdAt: Date.now() };
  if (!d.steps) d.steps = [];
  let withDate = !!d.deadline;

  const { sheet, close } = openSheet(`<div id="goal-form"></div>`, { onClose: onDone });
  const root = sheet.querySelector('#goal-form');

  const draw = () => {
    root.innerHTML = `
      <div class="sheet-h"><h3>${isNew ? 'Neues Ziel' : 'Ziel bearbeiten'}</h3><button class="icon-btn" data-x aria-label="Schließen">${ICON.close}</button></div>
      <div class="field"><label>Symbol</label><div class="emojis">${EMOJIS.map(e => `<button class="${e === d.emoji ? 'on' : ''}" data-emoji="${e}">${e}</button>`).join('')}</div></div>
      <div class="field"><label>Was ist dein Ziel?</label><input class="inp" id="g-title" maxlength="80" placeholder="z. B. 1.000 € sparen" value="${esc(d.title)}"></div>
      <div class="field"><label>Art des Ziels</label>
        <div class="seg">${[['einfach', 'Einfach'], ['zahl', 'Mit Zahl'], ['schritte', 'Mit Schritten']].map(([k, t]) => `<button class="${d.kind === k ? 'on' : ''}" data-kind="${k}">${t}</button>`).join('')}</div>
        <div class="hint">${d.kind === 'zahl' ? 'Für Ziele wie Sparen, Kilometer, Seiten – mit Fortschrittsbalken.' : d.kind === 'schritte' ? 'Teil dein Ziel in kleine Schritte auf und hake sie einzeln ab.' : 'Einfach abhaken, wenn du es geschafft hast.'}</div>
      </div>
      ${d.kind === 'zahl' ? `
        <div class="field row">
          <div><label>Zielwert</label><input class="inp" id="g-target" type="number" inputmode="decimal" min="0" placeholder="1300" value="${esc(d.target)}"></div>
          <div><label>Einheit</label><input class="inp" id="g-unit" maxlength="12" placeholder="€" value="${esc(d.unit)}"></div>
        </div>
        <div class="field"><label>Aktueller Stand</label>
          <div class="stepper"><button data-add="-1">−</button><input class="inp" id="g-current" type="number" inputmode="decimal" placeholder="0" value="${esc(d.current)}"><button data-add="1">+</button></div>
          <div class="hint">Trag hier ein, wie weit du schon bist.</div>
        </div>` : ''}
      ${d.kind === 'schritte' ? `
        <div class="field"><label>Schritte</label>
          <div class="steps">${d.steps.map((s, i) => `<div class="step ${s.done ? 'done' : ''}"><button class="check ${s.done ? 'on' : ''}" data-step="${i}">${ICON.check}</button><span>${esc(s.text)}</span><button class="x" data-del-step="${i}" aria-label="Entfernen">×</button></div>`).join('')}</div>
          <div class="add-step"><input class="inp" id="g-step" maxlength="80" placeholder="Neuer Schritt …"><button data-add-step aria-label="Schritt hinzufügen">+</button></div>
        </div>` : ''}
      <div class="field"><label>Bis wann? (freiwillig)</label>
        <div class="seg"><button class="${!withDate ? 'on' : ''}" data-date="0">Ohne Frist</button><button class="${withDate ? 'on' : ''}" data-date="1">Mit Datum</button></div>
        ${withDate ? `<input class="inp" id="g-deadline" type="date" style="margin-top:10px" value="${d.deadline || ''}">` : ''}
      </div>
      <div class="field"><label>Notiz / Warum ist es dir wichtig? (freiwillig)</label><textarea class="inp" id="g-note" maxlength="500" placeholder="Mein Warum …">${esc(d.note)}</textarea></div>
      <div class="btns">
        <button class="btn" data-save>${isNew ? 'Ziel speichern' : 'Änderungen speichern'}</button>
        ${!isNew ? `<button class="btn ghost" data-toggle>${d.done ? 'Wieder als offen markieren' : 'Als erreicht abhaken ✅'}</button><button class="btn danger" data-delete>Ziel löschen</button>` : ''}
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
    }
    if (withDate) d.deadline = v('g-deadline') || d.deadline || null;
  };

  const bind = () => {
    const on = (sel, fn) => root.querySelectorAll(sel).forEach(b => b.onclick = e => { e.preventDefault(); read(); fn(b); });
    on('[data-x]', () => close());
    on('[data-emoji]', b => { d.emoji = b.dataset.emoji; draw(); });
    on('[data-kind]', b => { d.kind = b.dataset.kind; draw(); });
    on('[data-date]', b => {
      withDate = b.dataset.date === '1';
      if (withDate && !d.deadline) { const t = new Date(); t.setMonth(t.getMonth() + 1); d.deadline = iso(t); }
      if (!withDate) d.deadline = null;
      draw();
    });
    on('[data-add]', b => { d.current = String(Math.max(0, (parseFloat(d.current) || 0) + Number(b.dataset.add))); root.querySelector('#g-current').value = d.current; });
    on('[data-step]', b => { const s = d.steps[b.dataset.step]; s.done = !s.done; draw(); });
    on('[data-del-step]', b => { d.steps.splice(Number(b.dataset.delStep), 1); draw(); });
    const addStep = () => {
      const i = root.querySelector('#g-step');
      const t = i.value.trim();
      if (!t) return;
      d.steps.push({ id: uid(), text: t, done: false });
      draw();
      root.querySelector('#g-step').focus();
    };
    on('[data-add-step]', addStep);
    root.querySelector('#g-step')?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); read(); addStep(); } });
    on('[data-save]', () => {
      if (!d.title) { toast('Bitte gib deinem Ziel einen Namen ✍️'); root.querySelector('#g-title').focus(); return; }
      const g = normalize(d);
      const wasDone = goal?.done;
      // Automatisch abhaken, wenn der Wert oder alle Schritte erreicht sind
      const reached = !g.done && ((g.kind === 'zahl' && g.target > 0 && g.current >= g.target) || (g.kind === 'schritte' && g.steps.length && g.steps.every(s => s.done)));
      if (isNew) db.goals.push(g); else Object.assign(goal, g);
      const target = isNew ? g : goal;
      save();
      close();
      if (reached && !wasDone) setDone(target, true);
      else toast(isNew ? 'Ziel gespeichert 🎯' : 'Gespeichert ✓', isNew ? '„' + randomQuote()[0] + '“' : '');
      onDone?.();
    });
    on('[data-toggle]', () => { const g = normalize(d); Object.assign(goal, g); save(); close(); setDone(goal, !goal.done); onDone?.(); });
    on('[data-delete]', async () => {
      if (await confirmSheet(`„${goal.title}“ wirklich löschen?`)) {
        db.goals = db.goals.filter(x => x.id !== goal.id); save(); toast('Ziel gelöscht'); onDone?.();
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
    steps: d.kind === 'schritte' ? d.steps : d.steps || [],
    deadline: d.deadline || null,
    note: (d.note || '').trim(),
  };
}

export { closeSheet };
