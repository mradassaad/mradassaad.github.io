// Shared by the page's scroll-driven figures.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
export const el = (tag, attrs = {}, parent, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  parent?.append(e); return e;
};
export const set = (e, attrs) => { for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t), part = (t, a, b) => ease(clamp((t - a) / (b - a)));
export const num = x => Math.round(x).toLocaleString('en-US');
export const still = matchMedia('(prefers-reduced-motion: reduce)');

// Words filled from the data: {name: text} into every [data-say=name] inside `root`.
export const say = (root, said) => $$('[data-say]', root).forEach(e => { if (e.dataset.say in said) e.textContent = said[e.dataset.say]; });
export function quoteIn(e, q) {
  const c = document.createElement('cite');
  e.textContent = `“${q.words}${/[.!?]$/.test(q.words) ? '' : ' …'}”`;
  c.textContent = q.by === 'agent' ? `The agent, reply ${q.reply}` : `The agent’s reasoning at reply ${q.reply}, as summarised by the model’s provider`;
  e.append(c);
}

// A pinned stage: one article a scene. `draw` lays the figure out for its size; `frame(i, t)` shows scene i at t, 0 to 1.
export function stage(section, draw, frame) {
  const words = $$('.words article', section), N = words.length, bar = $('.progress', section);
  section.style.height = `${N * 105 + 40}vh`;
  bar.innerHTML = '<i></i>'.repeat(N); const bars = $$('i', bar);
  let asked = false;
  const show = () => {
    asked = false;
    const box = section.getBoundingClientRect(); if (box.bottom < -innerHeight || box.top > 2 * innerHeight) return;
    const p = clamp(-box.top / (section.offsetHeight - innerHeight)) * N, i = Math.min(N - 1, Math.floor(p)), t = still.matches ? .88 : p - i;
    frame(i, t);
    words.forEach((w, j) => { w.style.opacity = j === i ? (i ? part(t, 0, .14) : 1) * (i === N - 1 ? 1 : 1 - part(t, .9, 1)) : 0; w.style.pointerEvents = j === i ? 'auto' : 'none'; });
    bars.forEach((c, j) => c.style.setProperty('--p', j < i ? 1 : j === i ? t : 0));
  };
  const ask = () => { if (!asked) { asked = true; requestAnimationFrame(show); } };
  const redraw = () => { draw(); ask(); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', redraw); still.addEventListener('change', ask);
  document.fonts.ready.then(redraw); redraw();
}

// A path through (x, y) points; null breaks it.
export const line = pts => { let d = '', open = false; for (const p of pts) { if (!p) { open = false; continue; } d += `${open ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`; open = true; } return d; };

// Places for dots on a line so that none overlap: [{x, dy}] in the order given.
export function swarm(xs, r, room = Infinity) {
  const order = xs.map((x, i) => i).sort((a, b) => xs[a] - xs[b]), put = [], out = [];
  for (const i of order) {
    let dy = 0;
    for (let k = 0; k < 60; k++) {
      dy = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * r * .9;
      if (!put.some(p => Math.hypot(p.x - xs[i], p.dy - dy) < 2 * r + 1)) break;
    }
    dy = clamp(dy, -room, room); put.push({ x: xs[i], dy }); out[i] = { x: xs[i], dy };
  }
  return out;
}
