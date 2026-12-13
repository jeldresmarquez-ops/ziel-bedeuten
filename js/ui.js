// Kleine Helfer: HTML, Bottom-Sheets, Toasts, Konfetti, Icons.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const ICON = {
  target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8l4.5 4.5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-13.5a2 2 0 0 1 2-2z"/><path d="M14 3.5V8h4.5M8 13h8M8 17h5"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  left: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  plusBig: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#8e7f96" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

// Termin-/Notizfarben
export const COLORS = [
  ['#ff8fab', 'Rosa'], ['#b794f6', 'Lila'], ['#6fa8ff', 'Blau'], ['#4fd1c5', 'Türkis'],
  ['#68d391', 'Grün'], ['#f6d365', 'Gelb'], ['#fba65d', 'Orange'], ['#ff6b6b', 'Rot'],
];

let closeCurrent = null;
export function openSheet(html, { full = false, onClose } = {}) {
  closeSheet();
  const root = document.getElementById('sheet-root');
  const back = document.createElement('div');
  back.className = 'backdrop';
  const sheet = document.createElement('div');
  sheet.className = 'sheet' + (full ? ' full' : '');
  sheet.innerHTML = '<div class="grab"></div>' + html;
  root.append(back, sheet);
  document.body.style.overflow = 'hidden';
  const close = () => {
    if (closeCurrent !== close) return;
    closeCurrent = null;
    back.remove(); sheet.remove();
    document.body.style.overflow = '';
    onClose?.();
  };
  closeCurrent = close;
  back.addEventListener('click', close);
  $$('[data-close]', sheet).forEach(b => b.addEventListener('click', close));
  return { sheet, close };
}
export function closeSheet() { closeCurrent?.(); }

export function toast(title, sub = '', ms = 3200) {
  const root = document.getElementById('toast-root');
  root.innerHTML = '';
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = esc(title) + (sub ? `<small>${esc(sub)}</small>` : '');
  root.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, ms);
}

export function confirmSheet(text, yes = 'Löschen') {
  return new Promise(res => {
    let answered = false;
    const { sheet, close } = openSheet(`
      <div class="sheet-h"><h3>${esc(text)}</h3></div>
      <div class="btns"><button class="btn danger" data-yes>${esc(yes)}</button><button class="btn ghost" data-close>Abbrechen</button></div>`,
      { onClose: () => { if (!answered) res(false); } });
    sheet.querySelector('[data-yes]').onclick = () => { answered = true; close(); res(true); };
  });
}

export function confetti() {
  const c = document.getElementById('confetti');
  const ctx = c.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const cols = ['#ff8fab', '#ffc2d1', '#b794f6', '#f6d365', '#ffffff', '#ff6f98'];
  const parts = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .42,
    vx: (Math.random() - .5) * 13, vy: -Math.random() * 15 - 5,
    w: 6 + Math.random() * 6, h: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
    col: cols[Math.floor(Math.random() * cols.length)],
  }));
  let frame = 0;
  const t0 = performance.now();
  setTimeout(() => ctx.clearRect(0, 0, innerWidth, innerHeight), 2600);
  (function tick() {
    frame = Math.max(frame, Math.round((performance.now() - t0) / 16.7));
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += .42; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - frame / 130);
      ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    if (++frame < 130) requestAnimationFrame(tick); else ctx.clearRect(0, 0, innerWidth, innerHeight);
  })();
  navigator.vibrate?.(30);
}
