// Lebendige Jelly-Form hinter den Ziel-Karten.
// Ein weicher Umriss (wie ein Gummibärchen-Kissen) wird laufend neu gezeichnet:
// die Kanten wogen langsam, wie Wackelpudding, der nie ganz stillhält.
// Die Farben kommen aus den Design-Variablen – Farbwechsel wirken sofort mit.

const NS = 'http://www.w3.org/2000/svg';
const PAD = 14;          // Platz rund um die Karte für die Wölbungen
const POINTS = 44;       // Punkte entlang des Umrisses
const live = new Set();
let running = false, last = 0;

const stillMode = () => document.documentElement.classList.contains('no-motion');

export function attachJelly(card, seed = Math.random() * 10) {
  if (card.querySelector(':scope > .jelly-bg')) return;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'jelly-bg');
  svg.setAttribute('aria-hidden', 'true');
  const gid = 'jg' + Math.random().toString(36).slice(2, 8);
  svg.innerHTML = `
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" style="stop-color:var(--accent-light)" stop-opacity=".92"/>
        <stop offset=".55" style="stop-color:var(--accent)" stop-opacity=".78"/>
        <stop offset="1" style="stop-color:var(--accent-deep)" stop-opacity=".62"/>
      </linearGradient>
      <radialGradient id="${gid}s" cx=".5" cy=".55" r=".6">
        <stop offset=".55" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity=".28"/>
      </radialGradient>
    </defs>
    <path class="j-glow2"/>
    <path class="j-glow"/>
    <path class="j-fill" fill="url(#${gid})"/>
    <path class="j-shade" fill="url(#${gid}s)"/>
    <path class="j-rim"/>
    <path class="j-shine"/>
    <path class="j-shine2"/>`;
  card.prepend(svg);
  const item = { card, svg, seed, paths: [...svg.querySelectorAll('path')], w: 0, h: 0 };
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
}

// Punkte auf einem „Squircle“ (zwischen Rechteck und Ellipse), radial gewellt
function outline(item, time, shrink = 0) {
  const W = item.w + PAD * 2, H = item.h + PAD * 2;
  const cx = W / 2, cy = H / 2;
  const a = W / 2 - PAD - 1 - shrink, b = H / 2 - PAD - 1 - shrink;
  const n = 2 / 4.2; // Rundheit
  const s = item.seed, t = time / 1000;
  const amp = Math.min(9, 3.6 + item.h / 28);
  const pts = [];
  for (let i = 0; i < POINTS; i++) {
    const th = (i / POINTS) * Math.PI * 2;
    const c = Math.cos(th), si = Math.sin(th);
    let x = cx + a * Math.sign(c) * Math.pow(Math.abs(c), n);
    let y = cy + b * Math.sign(si) * Math.pow(Math.abs(si), n);
    // sanfte Wellen, die langsam um die Form wandern
    const wob = amp * (0.55 * Math.sin(2 * th + t * 1.1 + s) + 0.35 * Math.sin(3 * th - t * 0.8 + s * 1.7) + 0.2 * Math.sin(5 * th + t * 1.6 + s * 0.6));
    const dx = x - cx, dy = y - cy, len = Math.hypot(dx, dy) || 1;
    // oben/unten stärker wogen als an den Seiten – wie bei einem Kissen
    const k = 0.55 + 0.45 * Math.abs(si);
    x += (dx / len) * wob * k;
    y += (dy / len) * wob * k;
    pts.push([x, y]);
  }
  return pts;
}

// Geschlossene, weiche Kurve durch alle Punkte (Catmull-Rom → Bézier)
function smooth(pts) {
  const p = i => pts[(i + pts.length) % pts.length];
  let d = `M${p(0)[0].toFixed(1)},${p(0)[1].toFixed(1)}`;
  for (let i = 0; i < pts.length; i++) {
    const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + 'Z';
}

// Glanzlicht oben links: ein schmaler, gebogener Streifen
function shine(item, time) {
  const W = item.w + PAD * 2;
  const x0 = PAD + 18, x1 = Math.min(W * 0.55, x0 + 220), y = PAD + 7 + Math.sin(time / 900 + item.seed) * 0.8;
  const bend = 5;
  return `M${x0},${y + bend} Q${x0 + 4},${y} ${x0 + 22},${y - 0.5} L${x1 - 14},${y - 0.5} Q${x1},${y} ${x1 - 6},${y + 3} L${x0 + 20},${y + 4} Q${x0 + 8},${y + 4.5} ${x0},${y + bend} Z`;
}

// zweites, kleines Glanzlicht unten rechts
function shine2(item, time) {
  const W = item.w + PAD * 2, H = item.h + PAD * 2;
  const x1 = W - PAD - 26, x0 = x1 - Math.min(70, W * 0.18), y = H - PAD - 7 + Math.sin(time / 1100 + item.seed) * 0.8;
  return `M${x0},${y} Q${(x0 + x1) / 2},${y + 3} ${x1},${y - 4} Q${(x0 + x1) / 2},${y + 1} ${x0},${y} Z`;
}

function draw(item, time) {
  const d = smooth(outline(item, time));
  const [glow2, glow, fill, shade, rim, sh, sh2] = item.paths;
  glow2.setAttribute('d', d);
  glow.setAttribute('d', d);
  fill.setAttribute('d', d);
  shade.setAttribute('d', d);
  rim.setAttribute('d', d);
  sh.setAttribute('d', shine(item, time));
  sh2.setAttribute('d', shine2(item, time));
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
