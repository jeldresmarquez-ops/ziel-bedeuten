// Lebendige Jelly-Form hinter den Ziel-Karten – wie ein glänzendes Gelee-Kissen.
// Aufbau (von hinten nach vorn):
//   Körper mit Tiefe (hell oben links, satter am Rand) · Innenschatten unten ·
//   weiches Innenlicht am Rand · großes, weiches Glanzlicht ·
//   feiner heller Rand · scharfe Glanzkante oben links · Reflex unten rechts.
// Das Leuchten nach außen ist ein ruhiger CSS-Schatten (schont den Akku).
// Der Umriss wogt langsam und gleichmäßig – nur zwei große, sanfte Wellen.

const NS = 'http://www.w3.org/2000/svg';
const PAD = 12;
const POINTS = 56;
const live = new Set();
let running = false, last = 0;

const stillMode = () => document.documentElement.classList.contains('no-motion');

export function attachJelly(card, seed = Math.random() * 10) {
  if (card.querySelector(':scope > .jelly-bg')) return;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'jelly-bg');
  svg.setAttribute('aria-hidden', 'true');
  const id = 'j' + Math.random().toString(36).slice(2, 8);
  svg.innerHTML = `
    <defs>
      <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style="stop-color:color-mix(in srgb, var(--accent) 80%, #4a0030)" stop-opacity=".92"/>
        <stop offset="1" style="stop-color:color-mix(in srgb, var(--accent) 58%, #4a0030)" stop-opacity=".92"/>
      </linearGradient>
      <filter id="${id}b" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="4.5"/></filter>
      <linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1">
        <stop offset=".4" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".32"/>
      </linearGradient>
      <linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".7"/>
        <stop offset=".3" stop-color="#fff" stop-opacity=".06"/>
        <stop offset=".75" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#fff" stop-opacity=".3"/>
      </linearGradient>
      <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity=".9"/>
        <stop offset=".5" stop-color="#fff" stop-opacity=".25"/>
        <stop offset="1" stop-color="#fff" stop-opacity=".55"/>
      </linearGradient>
      <radialGradient id="${id}s" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#fff" stop-opacity=".38"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff" stop-opacity="0"/>
        <stop offset=".3" stop-color="#fff" stop-opacity=".95"/>
        <stop offset=".7" stop-color="#fff" stop-opacity=".85"/>
        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="${id}c"><path/></clipPath>
    </defs>
    <path class="j-body" fill="url(#${id}f)"/>
    <path class="j-depth" fill="url(#${id}d)"/>
    <g clip-path="url(#${id}c)">
      <path class="j-glowin" fill="none" style="stroke:var(--accent-light)" stroke-width="16" stroke-opacity=".95" filter="url(#${id}b)"/>
      <path class="j-inner" fill="none" stroke="url(#${id}i)" stroke-width="10"/>
      <ellipse class="j-spec" fill="url(#${id}s)"/>
    </g>
    <path class="j-rim" fill="none" stroke="url(#${id}r)" stroke-width="1.6"/>
    <path class="j-hi" fill="none" stroke="url(#${id}h)" stroke-width="3" stroke-linecap="round"/>
    <path class="j-hi2" fill="none" stroke="url(#${id}h)" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    <circle class="j-dot" r="2" fill="#fff" opacity=".9"/>`;
  card.prepend(svg);
  const q = s => svg.querySelector(s);
  const item = {
    card, svg, seed, w: 0, h: 0,
    shape: [q('.j-body'), q('.j-depth'), q('.j-glowin'), q('.j-inner'), q('.j-rim'), q('clipPath path')],
    hi: q('.j-hi'), hi2: q('.j-hi2'), dot: q('.j-dot'), spec: q('.j-spec'),
  };
  live.add(item);
  measure(item);
  draw(item, performance.now());
  if (!running) { running = true; requestAnimationFrame(loop); }
}

function measure(item) {
  item.w = item.card.offsetWidth;
  item.h = item.card.offsetHeight;
  const W = item.w + PAD * 2, H = item.h + PAD * 2;
  item.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  item.svg.style.width = W + 'px';
  item.svg.style.height = H + 'px';
  // großes, weiches Glanzlicht oben links (bleibt ruhig)
  item.spec.setAttribute('cx', PAD + Math.min(80, item.w * 0.22));
  item.spec.setAttribute('cy', PAD + item.h * 0.16);
  item.spec.setAttribute('rx', Math.min(130, item.w * 0.36));
  item.spec.setAttribute('ry', Math.max(16, item.h * 0.3));
}

// Punkt auf dem Umriss für Winkel th (0 = rechts, π/2 = unten)
function point(item, th, time, inset = 0) {
  const W = item.w + PAD * 2, H = item.h + PAD * 2;
  const cx = W / 2, cy = H / 2;
  const a = W / 2 - PAD - inset, b = H / 2 - PAD - inset;
  const n = 2 / 4.6; // Rundheit (zwischen Rechteck und Ellipse)
  const c = Math.cos(th), s = Math.sin(th);
  const x = cx + a * Math.sign(c) * Math.pow(Math.abs(c), n);
  const y = cy + b * Math.sign(s) * Math.pow(Math.abs(s), n);
  const t = time / 1000, sd = item.seed;
  const amp = Math.min(6.5, 2.6 + item.h / 34);
  // zwei große, langsame Wellen – ruhig und gleichmäßig
  const wob = amp * (0.62 * Math.sin(2 * th + t * 0.85 + sd) + 0.38 * Math.sin(3 * th - t * 0.6 + sd * 1.7));
  const k = 0.35 + 0.65 * Math.abs(s); // oben/unten mehr Bewegung als an den Seiten
  const dx = x - cx, dy = y - cy, len = Math.hypot(dx, dy) || 1;
  return [x + (dx / len) * wob * k, y + (dy / len) * wob * k];
}

const f = v => v.toFixed(1);

// Weiche Kurve durch Punkte (Catmull-Rom → Bézier), geschlossen oder offen
function curve(pts, closed) {
  const n = pts.length;
  const p = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  const end = closed ? n : n - 1;
  for (let i = 0; i < end; i++) {
    const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}

function arc(item, time, from, to, inset, steps = 14) {
  const pts = [];
  for (let i = 0; i <= steps; i++) pts.push(point(item, from + (to - from) * i / steps, time, inset));
  return curve(pts, false);
}

function draw(item, time) {
  const pts = [];
  for (let i = 0; i < POINTS; i++) pts.push(point(item, (i / POINTS) * Math.PI * 2, time));
  const d = curve(pts, true);
  item.shape.forEach(p => p.setAttribute('d', d));
  // scharfe Glanzkante oben links, knapp innerhalb des Rands
  item.hi.setAttribute('d', arc(item, time, Math.PI * 1.06, Math.PI * 1.4, 5));
  // kleiner Reflex unten rechts
  item.hi2.setAttribute('d', arc(item, time, Math.PI * 0.1, Math.PI * 0.28, 5, 8));
  const [x, y] = point(item, Math.PI * 1.46, time, 5);
  item.dot.setAttribute('cx', f(x + 10));
  item.dot.setAttribute('cy', f(y));
}

function loop(now) {
  for (const item of live) {
    if (!item.card.isConnected) { live.delete(item); continue; }
    if (item.card.offsetWidth !== item.w || item.card.offsetHeight !== item.h) { measure(item); draw(item, now); }
  }
  if (!live.size) { running = false; return; }
  // ~30 Bilder pro Sekunde reichen für das langsame Wogen und schonen den Akku
  if (now - last > 33 && !document.hidden && !stillMode()) {
    last = now;
    live.forEach(item => draw(item, now));
  }
  requestAnimationFrame(loop);
}

addEventListener('resize', () => live.forEach(item => { measure(item); draw(item, performance.now()); }));
