// One session with the co-pilot on McAlpine Creek, told from the app's own record.
import { $, $$, el, set, clamp, mix, part, num, still, say, stage, line } from './lib.js';
const D = await (await fetch('data/session.json')).json(), section = $('#session'), box = $('.canvas', section);
const OUT = '02146750', SAR = '02146600', step = k => D.steps.find(s => s.label === k), fit = (k, g) => step(k).fit[g]?.[0];
const f2 = v => v.toFixed(2), pct = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v))}%`;
say(section, { area: Math.round(D.area), kept: `${Math.round(D.baseflow.kept * 100)}%`, outlet_first: f2(fit('s06', OUT)), outlet_last: f2(fit('s08', OUT)), outlet_search: f2(fit('o10', OUT)),
  volume_before: `${Math.abs(Math.round(step('s06').fit[OUT][1]))}%`, volume_after: `${Math.ceil(Math.abs(step('s08').fit[OUT][1]))}%`, tries: D.tries });
$$('[data-steer]', section).forEach(e => { const b = document.createElement('b'); b.textContent = 'Steered'; e.append(b, D.steered[e.dataset.steer].replace("'", '’')); });
$$('[data-quote]', section).forEach(e => { const c = document.createElement('cite'); c.textContent = 'The co-pilot'; e.append(`“${D.quotes[e.dataset.quote].words}”`, c); });
$('#about').textContent = `${D.model} at ${D.reasoning} reasoning, in ${D.program}: ${D.runs_used} runs, ${D.searches} of them searches, in ${D.minutes} minutes and for $${D.cost.toFixed(2)} of model use. Every figure on this page is drawn from the session’s own record.`;
{ const t = $('#runs'); t.innerHTML = `<thead><tr><th>Step</th><th>Kept</th>${D.gauges.map(g => `<th>${g.name}</th>`).join('')}</tr></thead>`; const b = t.createTBody();
  D.steps.forEach((s, i) => { const r = b.insertRow(); [`${i + 1}. ${s.kind === 'search' ? 'Search' : 'Run'}`, s.kind === 'search' ? '' : s.kept ? 'Yes' : 'No', ...D.gauges.map(g => s.fit[g.id] ? f2(s.fit[g.id][0]) : '')].forEach(v => r.insertCell().textContent = v); }); }

const order = ['02146562', '0214655255', '0214657975', '02146700'], name = g => D.gauges.find(x => x.id === g).name;
const flood = D.flood, t0 = Date.parse(flood.start + 'Z') + flood.utc_offset_hours * 36e5, storms = [...D.storms.filter(s => !s.large), ...D.storms.filter(s => s.large)], small7 = D.storms.filter(s => !s.large).length;
const MONTHS = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];
let G = {};

function draw() {
  box.textContent = ''; const W = box.clientWidth, H = box.clientHeight, small = W < 600; G = { W, H, small };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Map of McAlpine Creek with the model growing on it, and charts of measured flow against the model’s' }, box), thin = { 'vector-effect': 'non-scaling-stroke' };
  // ---- the map: large, or shrunk into the upper part beside a chart
  const k = Math.cos(35.13 * Math.PI / 180), xs = D.outline.map(p => p[0] * k), ys = D.outline.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = small ? 14 : 26, side = small ? 24 : 70, s = Math.min((W - 2 * pad - 2 * side) / (x1 - x0), (H - 2 * pad) / (y1 - y0)), P = ([lo, la]) => [W / 2 + (lo * k - (x0 + x1) / 2) * s, H / 2 + ((y0 + y1) / 2 - la) * s];
  G.split = small ? 0 : H * .43; G.z = (H * .43 - 20) / ((y1 - y0) * s); G.mid = (H * .43 - 6) / 2;
  G.mapped = el('g', {}, svg); const m = G.map = el('g', {}, G.mapped);
  el('path', { d: line(D.outline.map(P)) + 'Z', fill: 'var(--wood)', stroke: 'var(--contour)', 'stroke-width': 1.5, ...thin }, m);
  const shade = [.3, .22, .34, .26, .16, .24, .12, .18];
  G.subs = D.subbasins.map((b, j) => ({ b, e: el('path', { d: b.rings.map(r => line(r.map(P)) + 'Z').join(''), fill: 'var(--model)', 'fill-opacity': shade[j], stroke: 'var(--model)', 'stroke-opacity': .14, 'stroke-width': .7, opacity: 0, ...thin }, m) }));
  el('path', { d: D.streams.map(q => line(q.map(P))).join(''), fill: 'none', stroke: 'var(--water)', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...thin }, m);
  G.reaches = D.reaches.map(r => ({ r, e: el('path', { d: line(r.line.map(P)), fill: 'none', stroke: 'var(--model)', 'stroke-width': 5, 'stroke-opacity': .8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '0 1', opacity: 0 }, m) }));
  G.gauges = D.gauges.map(g => { const e = el('g', {}, G.mapped), left = ['McMullen Creek', 'Campbell Creek'].includes(g.name) || (g.id === OUT && !small);
    el('circle', { r: 9, fill: 'var(--paper)' }, e); el('circle', { r: 9, fill: 'none', stroke: 'var(--line)', 'stroke-width': 4 }, e);
    const ring = el('circle', { r: 9, fill: 'none', stroke: 'var(--model)', 'stroke-width': 4, pathLength: 1, 'stroke-dasharray': '0 1', transform: 'rotate(-90)' }, e), dot = el('circle', { r: 5, fill: 'var(--water)' }, e), short = small ? g.name.replace(' Creek', '').replace('Upper McAlpine', 'Upper') : g.name;
    return { g, e, at: P(g.at), ring, dot, short, text: el('text', { x: left ? -16 : 16, y: 5, 'text-anchor': left ? 'end' : 'start', class: 'strong halo' }, e, short) }; });
  // ---- the charts, all in one frame
  const top = G.split, L = small ? 34 : 54, R = W - 8, T = top + (small ? 58 : 66), B = H - 30; Object.assign(G, { L, R, T, B });
  const chart = title => { const g = el('g', { opacity: 0 }, svg); el('text', { x: 0, y: top + 14 }, g, title); return g; };
  const key = (g, items, y = top + 36) => { let x = 0; items.forEach(([kind, text]) => { if (kind === 'ghost') el('circle', { cx: x + 6, cy: y - 4, r: 4.5, fill: 'var(--paper)', stroke: 'var(--soft)', 'stroke-width': 2 }, g); else el('rect', { x, y: y - 10, width: 12, height: 12, rx: 2, fill: `var(--${kind})` }, g); el('text', { x: x + 18, y, class: 'strong' }, g, text); x += 18 + text.length * (small ? 6.1 : 7.3) + 20; }); };
  { // runoff by month
    const g = G.months = chart(small ? 'Runoff of the four headwaters, inches a month' : 'Runoff of the four headwaters together, inches in each month'); key(g, [['water', 'Measured'], ['model', 'Model'], ['ghost', 'Before']]);
    const M = D.months, top6 = 6.2, y = v => B - v / top6 * (B - T), w = (R - L) / 12; G.my = y;
    [0, 2, 4, 6].forEach(v => { el('path', { d: `M${L} ${y(v)}H${R}`, stroke: 'var(--line)', 'stroke-width': v ? .8 : 1.5 }, g); el('text', { x: L - 7, y: y(v) + 4, 'text-anchor': 'end' }, g, v); });
    G.bars = MONTHS.map((n, i) => { const x = L + i * w, b = Math.min(w * .36, 26), c = x + w / 2; el('text', { x: c, y: B + 18, 'text-anchor': 'middle' }, g, small ? n[0] : n); el('rect', { x: c - b - 1, y: y(M.observed[i]), width: b, height: B - y(M.observed[i]), fill: 'var(--water)' }, g);
      return { i, sim: el('rect', { x: c + 1, width: b, fill: 'var(--model)' }, g), was: el('circle', { cx: c + 1 + b / 2, cy: y(M.s02[i]), r: small ? 3 : 4.5, fill: 'var(--paper)', stroke: 'var(--soft)', 'stroke-width': 2, opacity: 0 }, g) }; });
  }
  { // too much or too little water, gauge by gauge
    const g = G.water = chart(small ? 'Water over the year, against measured' : 'Water over the whole year, against what was measured'), l = small ? 84 : 140, x = v => l + (v + 30) / 70 * (R - l - 24), h = (B - T) / 4; G.wx = x;
    G.phase = el('text', { x: 0, y: top + 38, class: 'strong' }, g);
    [-20, 0, 20, 40].forEach(v => { el('path', { d: `M${x(v)} ${T - 6}V${B}`, stroke: v ? 'var(--line)' : 'var(--ink)', 'stroke-width': v ? .8 : 1.5 }, g); el('text', { x: x(v), y: B + 18, 'text-anchor': 'middle' }, g, v ? pct(v) : small ? '0' : 'Same as measured'); });
    G.rows = order.map((id, j) => { const y = T + (j + .5) * h, v = D.baseflow.volume[id]; el('text', { x: 0, y: y + 4, class: 'strong' }, g, small ? name(id).replace(' Creek', '').replace('Upper McAlpine', 'Upper') : name(id));
      const trail = el('path', { stroke: 'var(--model)', 'stroke-width': 2, 'stroke-opacity': .5 }, g), ghosts = [0, 1].map(n => el('circle', { cx: x(v[n]), cy: y, r: 5, fill: 'var(--paper)', stroke: 'var(--soft)', 'stroke-width': 2, opacity: 0 }, g));
      return { v, y, trail, ghosts, dot: el('circle', { cy: y, r: 7, fill: 'var(--model)' }, g), text: el('text', { y: y - 12, 'text-anchor': 'middle', class: 'strong halo' }, g) }; });
  }
  { // each storm's peak at the outlet
    const g = G.storms = chart(small ? 'Peak flow at the outlet, against measured' : 'Peak flow of each storm at the outlet, against what was measured'); key(g, [['model', 'Model'], ['ghost', 'Before']]);
    const y = v => T + 10 + (80 - v) / 164 * (B - T - 14), gap = small ? 12 : 34, w = (R - L - gap) / storms.length, x = i => L + (i + .5) * w + (i >= small7 ? gap : 0); G.sy = y;
    [80, 40, 0, -40].forEach(v => { el('path', { d: `M${L} ${y(v)}H${R}`, stroke: v ? 'var(--line)' : 'var(--water)', 'stroke-width': v ? .8 : 2.5 }, g); el('text', { x: L - 7, y: y(v) + 4, 'text-anchor': 'end', ...(v ? {} : { class: 'strong' }) }, g, v ? pct(v) : '0'); });
    el('text', { x: (x(0) + x(small7 - 1)) / 2, y: y(80) - 8, 'text-anchor': 'middle', class: 'strong' }, g, 'Ordinary storms'); el('text', { x: (x(small7) + x(storms.length - 1)) / 2, y: y(80) - 8, 'text-anchor': 'middle', class: 'strong' }, g, 'Floods');
    G.stems = storms.map((s, i) => { const d = new Date(s.day + 'T00:00Z'), mon = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }); el('text', { x: x(i), y: B + 10, 'text-anchor': 'middle' }, g, small ? d.getUTCDate() : `${d.getUTCDate()} ${mon}`); if (small) el('text', { x: x(i), y: B + 23, 'text-anchor': 'middle' }, g, mon);
      return { s, x: x(i), stem: el('path', { stroke: 'var(--model)', 'stroke-width': small ? 3 : 4 }, g), was: el('circle', { cx: x(i), r: small ? 4 : 5, fill: 'var(--paper)', stroke: 'var(--soft)', 'stroke-width': 2 }, g), dot: el('circle', { cx: x(i), r: small ? 5 : 7, fill: 'var(--model)' }, g), text: el('text', { x: x(i), 'text-anchor': 'middle', class: 'strong halo' }, g) }; });
  }
  { // the flood at the outlet
    const g = G.flood = chart(small ? 'Hurricane Florence at the outlet, cfs' : 'Hurricane Florence at the outlet, flow in cfs'); key(g, [['water', 'Measured'], ['model', 'Model']]);
    const n = flood.observed.length, X = i => L + i / (n - 1) * (R - L), Y = v => B - v / 20000 * (B - T); G.fX = X; G.fY = Y;
    [0, 5000, 10000, 15000, 20000].forEach(v => { el('path', { d: `M${L} ${Y(v)}H${R}`, stroke: 'var(--line)', 'stroke-width': v ? .8 : 1.5 }, g); el('text', { x: L - 7, y: Y(v) + 4, 'text-anchor': 'end' }, g, small ? `${v / 1000}k` : num(v)); });
    for (let i = 0; i < n; i++) { const d = new Date(t0 + i * 18e5); if (!d.getUTCHours() && !d.getUTCMinutes() && i < n - 4) { el('path', { d: `M${X(i)} ${B}v5`, stroke: 'var(--soft)' }, g); el('text', { x: X(i) + 4, y: B + 18 }, g, `${d.getUTCDate()} Sep`); } }
    const pts = flood.observed.map((v, i) => [X(i), Y(v ?? 0)]); el('path', { d: `${line(pts)}L${R} ${B}L${L} ${B}Z`, fill: 'var(--water)', 'fill-opacity': .16 }, g); el('path', { d: line(pts), fill: 'none', stroke: 'var(--water)', 'stroke-width': 2.2 }, g);
    G.was = el('path', { d: line(flood.s08.map((v, i) => [X(i), Y(v)])), fill: 'none', stroke: 'var(--soft)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4', opacity: 0 }, g); G.sim = el('path', { fill: 'none', stroke: 'var(--model)', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, g);
    G.big = el('text', { x: R, y: T + 22, 'text-anchor': 'end', class: 'big halo' }, g); el('text', { x: R, y: T + 40, 'text-anchor': 'end', class: 'halo' }, g, small ? 'fit over the year' : 'fit at the outlet over the whole year');
  }
}

// which run the rings show, by scene: from one run to the next as t passes
const RUNS = [[], ['s01', 's02', .62, .8], ['s02', 's03', .3, .5], ['s03', 's04', .62, .8], ['s05', 's06', .5, .6], ['s06', 's08', .3, .55], ['s08', 'o10', .35, .65], ['o10', 's08', .7, .85], ['s08', 's08', 0, 1]];
const CHARTS = { months: 2, water: 3, flood: 6 };

function frame(i, t) {
  const { W, H, small } = G, charted = j => [2, 3, 5, 6, 7].includes(j), into = part(t, 0, .16), c = charted(i) ? (charted(i - 1) ? 1 : into) : charted(i - 1) ? 1 - into : 0;
  const z = small ? 1 : mix(1, G.z, c), cy = small ? H / 2 : mix(H / 2, G.mid, c), at = ([x, y]) => [W / 2 + (x - W / 2) * z, cy + (y - H / 2) * z];
  G.mapped.setAttribute('opacity', small ? 1 - part(c, 0, .5) : 1); G.map.setAttribute('transform', `translate(${W / 2} ${cy}) scale(${z}) translate(${-W / 2} ${-H / 2})`);
  // the model grows: headwaters, then down to Sardis Road, then to the outlet
  const grown = [0, i > 1 ? 1 : i === 1 ? t / .45 : 0, i > 4 ? 1 : i === 4 ? (t - .05) / .3 : 0, i > 4 ? 1 : i === 4 ? (t - .48) / .32 : 0], nth = [0, 0, 0, 0];
  G.subs.forEach(({ b, e }) => e.setAttribute('opacity', part(clamp(grown[b.stage]), .1 + .18 * nth[b.stage]++, .4 + .18 * nth[b.stage])));
  G.reaches.forEach(({ r, e }) => { const u = part(clamp(grown[r.stage]), .35, 1); set(e, { opacity: u ? 1 : 0, 'stroke-dasharray': `${u} 1`, 'stroke-width': 5 / z * mix(1, .7, c) }); });
  const [a, b, from, to] = RUNS[i], m = a ? part(t, from, to) : 0, shown = i === 1 ? part(t, .4, .5) : i > 1 ? 1 : 0;
  G.gauges.forEach(({ g, e, at: p, ring, dot, short, text }, j) => {
    const [x, y] = at(p), u = a ? fit(a, g.id) : undefined, w = a ? fit(b, g.id) : undefined, new_ = u === undefined && w !== undefined ? m : i === 4 && g.id === SAR ? part(t, .32, .42) : 1, v = w === undefined ? undefined : mix(u ?? w, w, m), on = v === undefined ? 0 : shown * new_;
    set(e, { transform: `translate(${x} ${y})`, opacity: i ? 1 : part(t, .1 + j * .08, .25 + j * .08) }); if (still.matches) e.setAttribute('opacity', 1);
    set(ring, { 'stroke-dasharray': `${on * clamp(v ?? 0)} 1`, opacity: on > .02 ? 1 : 0 }); set(dot, { r: mix(5, 3.5, on) }); text.textContent = short + (on > .5 ? `  ${f2(v)}` : ''); });
  const show = (g, on) => g.setAttribute('opacity', on ? (charted(i - 1) ? part(t, 0, .1) : part(t, .1, .22)) : 0);
  for (const k in CHARTS) show(G[k], i === CHARTS[k]); show(G.storms, i === 5 || i === 7);
  if (i === 2) { const u = part(t, .3, .55), M = D.months; G.bars.forEach(({ i: n, sim, was }) => { const y = G.my(mix(M.s02[n], M.s03[n], u)); set(sim, { y, height: G.B - y }); was.setAttribute('opacity', u > 0 && Math.abs(M.s02[n] - M.s03[n]) > .15 ? 1 : 0); }); }
  if (i === 3) { const u = part(t, .24, .4), w = part(t, .62, .78), S = D.baseflow.searched.map(v => Math.round(v * 100));
    G.phase.textContent = w > .5 ? `Kept: ${Math.round(D.baseflow.kept * 100)}% of the seepage returns to the creek` : u > .5 ? (small ? `Searches: ${Math.min(...S)} to ${Math.max(...S)}% returns` : `What the searches found: ${Math.min(...S)} to ${Math.max(...S)}% of the seepage returns to the creek`) : `Before: ${Math.round(D.baseflow.before * 100)}% of the seepage returns to the creek`;
    G.rows.forEach(({ v, y, ghosts, dot, trail, text }) => { const n = mix(mix(v[0], v[1], u), v[2], w), x = G.wx(n), src = w ? v[1] : v[0]; dot.setAttribute('cx', x); ghosts[0].setAttribute('opacity', u && !w ? 1 : 0); ghosts[1].setAttribute('opacity', w ? 1 : 0); trail.setAttribute('d', `M${G.wx(src)} ${y}H${x}`); text.setAttribute('x', x); text.textContent = pct(n); }); }
  if (i === 5 || i === 7) { const [p, q] = i === 5 ? ['s06', 's08'] : ['s08', 'o10'], u = i === 5 ? part(t, .3, .55) : part(t, .22, .45), zero = G.sy(0);
    G.stems.forEach(({ s, x, stem, was, dot, text }) => { const v = mix(s.error[p], s.error[q], u), y = G.sy(v); stem.setAttribute('d', `M${x} ${zero}V${y}`); set(was, { cy: G.sy(s.error[p]), opacity: u && Math.abs(s.error[p] - s.error[q]) > 4 ? 1 : 0 }); dot.setAttribute('cy', y); text.setAttribute('y', v > 0 ? y - 12 : y + 21); text.textContent = small && s.large === false && Math.abs(v) < 3 ? '' : pct(v); }); }
  if (i === 6) { const u = part(t, .35, .65); G.sim.setAttribute('d', line(flood.s08.map((v, n) => [G.fX(n), G.fY(mix(v, flood.o10[n], u))]))); G.was.setAttribute('opacity', u ? 1 : 0); G.big.textContent = f2(mix(fit('s08', OUT), fit('o10', OUT), u)); }
}
stage(section, draw, frame);
