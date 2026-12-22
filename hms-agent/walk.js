// One trial on McAlpine Creek, told from its record.
import { $, el, set, clamp, mix, part, num, still, say, quoteIn, stage, line, $$ } from './lib.js';
const D = await (await fetch('data/walk.json')).json(), S = D.say, section = $('#walk'), box = $('.canvas', section);
const minus = v => (Math.sign(v) * Math.round(Math.abs(v) * 100) / 100).toFixed(2).replace('-', '−');
say(section, { area: Math.round(S.area), model: D.model, first_nse: minus(S.first_nse), slowed_nse: S.slowed_nse.toFixed(2), flood_first: num(S.flood_first), flood_observed: num(S.flood_observed),
  storm_middle: num(S.storm_middle), storm_outlet: num(S.storm_outlet), storm_first: num(S.storm_first), storm_hours: S.storm_hours, travel_before: S.travel_before, travel_after: S.travel_after,
  searches: S.searches, last_nse: S.last_nse.toFixed(2), score: D.score.toFixed(2), script: D.script.toFixed(2) });
$$('[data-quote]', section).forEach(e => quoteIn(e, D.quotes[e.dataset.quote]));
$('#about').textContent = `${D.model} at ${D.reasoning} reasoning, drawn from its own record: ${D.replies} replies, ${D.runs_used} of the ${D.runs_allowed} runs allowed, ` +
  `${Math.floor(D.minutes / 60)} hours ${D.minutes % 60} minutes and $${D.cost.toFixed(2)}, with no help from a person.`;
{ const t = $('#runs'); t.innerHTML = `<thead><tr><th>Reply</th><th>What it did</th>${D.gauges.map(g => `<th>${g.name}</th>`).join('')}</tr></thead>`; const b = t.createTBody();
  D.steps.forEach(s => { const r = b.insertRow(); [s.reply, s.kind === 'search' ? 'Search by HEC-HMS' : 'Run', ...D.gauges.map(g => s.found.includes(g.id) ? minus(s.fit[g.id][0]) : '')].forEach(v => r.insertCell().textContent = v); }); }

const N1 = D.seen.observed.length, N3 = N1 + D.unseen.observed.length, st = D.storm, t0 = Date.parse(st.start + 'Z') + st.utc_offset_hours * 36e5;
const top = xs => xs.reduce((a, v, i) => (v ?? -1) > (xs[a] ?? -1) ? i : a, 0), pMid = top(st.middle), pOut = top(st.observed);
const upstream = ['Campbell Creek', 'Upper McAlpine', 'Irvins Creek', 'McMullen Creek', 'Sardis Road', 'Outlet'], gauges = upstream.map(n => D.gauges.find(g => g.name === n));
let G = {};

function draw() {
  box.textContent = ''; const W = box.clientWidth, H = box.clientHeight, small = W < 600; G = { W, H, small };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Map of the McAlpine Creek model and, below it, measured flow and the model’s flow' }, box), defs = el('defs', {}, svg);
  const hatch = el('pattern', { id: 'hatch-w', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('rect', { width: 9, height: 9, fill: 'var(--cover)' }, hatch); el('path', { d: 'M0 0V9', stroke: 'var(--hatch)', 'stroke-width': 1.5 }, hatch);
  // ---- map: laid out large, and shrunk into the upper part when the chart comes
  const k = Math.cos(35.13 * Math.PI / 180), xs = D.outline.map(p => p[0] * k), ys = D.outline.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = small ? 12 : 26, side = small ? 0 : 60, s = Math.min((W - 2 * pad - 2 * side) / (x1 - x0), (H - 2 * pad) / (y1 - y0));
  const P = ([lo, la]) => [W / 2 + (lo * k - (x0 + x1) / 2) * s, H / 2 + ((y0 + y1) / 2 - la) * s];
  G.split = H * (small ? .47 : .53); G.z = (G.split - (small ? 14 : 24)) / ((y1 - y0) * s); G.mid = (G.split - 6) / 2; G.P = P;
  const m = G.map = el('g', {}, svg), thin = { 'vector-effect': 'non-scaling-stroke' };
  el('path', { d: line(D.outline.map(P)) + 'Z', fill: 'var(--wood)', stroke: 'var(--contour)', 'stroke-width': 1.5, ...thin }, m);
  G.subs = D.subbasins.map((b, j) => el('path', { d: b.rings.map(r => line(r.map(P)) + 'Z').join(''), fill: 'var(--model)', 'fill-opacity': [.34, .2, .3, .24, .16, .1, .28, .14, .2, .08][j], stroke: 'var(--model)', 'stroke-opacity': .16, 'stroke-width': .7, opacity: 0, ...thin }, m));
  G.order = [0, 1, 2, 3, 4, 5, 6, 8, 7, 9];
  G.streams = el('path', { d: D.streams.map(q => line(q.map(P))).join(''), fill: 'none', stroke: 'var(--water)', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...thin }, m);
  G.reaches = D.reaches.map(r => el('path', { d: line(r.line.map(P)), fill: 'none', stroke: 'var(--model)', 'stroke-width': 5, 'stroke-opacity': .8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 }, m));
  const reach = n => D.reaches.find(r => r.name.endsWith(n)).line; G.creek = [...reach('Sardis-Fourmile'), ...reach('Fourmile-Outlet')].map(P);
  G.marks = el('g', {}, svg); G.pulse = el('circle', { fill: 'var(--water)', stroke: 'var(--paper)', 'stroke-width': 2, opacity: 0 }, svg);
  G.gauges = gauges.map(g => { const e = el('g', {}, G.marks), right = !['McMullen Creek', 'Campbell Creek', 'Outlet'].includes(g.name) || (small && g.name === 'Outlet'); const at = P(g.at);
    el('circle', { r: 9, fill: 'var(--paper)' }, e); el('circle', { r: 9, fill: 'none', stroke: 'var(--line)', 'stroke-width': 4 }, e);
    const ring = el('circle', { r: 9, fill: 'none', stroke: 'var(--model)', 'stroke-width': 4, pathLength: 1, 'stroke-dasharray': '0 1', transform: 'rotate(-90)' }, e), dot = el('circle', { r: 5, fill: 'var(--water)' }, e);
    const name = el('text', { x: right ? 16 : -16, y: 1, 'text-anchor': right ? 'start' : 'end', class: 'strong halo' }, e, small ? g.name.replace(' Creek', '').replace('Upper McAlpine', 'Upper') : g.name), fit = el('text', { x: right ? 16 : -16, y: 16, 'text-anchor': right ? 'start' : 'end', class: 'halo' }, e, `${g.area} sq mi`); name.dataset.name = name.textContent;
    return { g, e, at, ring, dot, name, fit }; });
  // ---- chart
  const L = G.L = small ? 40 : 54, T = G.T = G.split + (small ? 26 : 34), B = G.B = H - 24; G.chart = el('g', {}, svg);
  el('rect', { x: L, y: T - 12, width: W - L, height: B - T + 13 }, el('clipPath', { id: 'plot-w' }, defs));
  G.title = el('text', { x: 0, y: G.split + 10, class: 'halo' }, G.chart); G.grid = el('g', {}, G.chart); const plot = el('g', { 'clip-path': 'url(#plot-w)' }, G.chart);
  G.up = el('path', { stroke: 'var(--water)', 'stroke-width': 2, 'stroke-dasharray': '5 5', fill: 'none' }, plot);
  G.obs = el('path', { stroke: 'var(--water)', fill: 'var(--water)', 'stroke-width': 2, 'fill-opacity': .14, 'stroke-linejoin': 'round' }, plot);
  G.sim = el('path', { stroke: 'var(--model)', fill: 'none', 'stroke-width': 2, 'stroke-linejoin': 'round' }, plot);
  G.cover = el('rect', { y: T - 12, height: B - T + 12, fill: 'url(#hatch-w)' }, plot); G.tags = el('g', {}, G.chart);
  G.key = el('g', {}, G.chart); { const y = G.split + 6, x = W - (small ? 122 : 170); el('path', { d: `M${x} ${y}h16`, stroke: 'var(--water)', 'stroke-width': 3 }, G.key); el('text', { x: x + 21, y: y + 4, class: 'strong halo' }, G.key, 'Measured'); el('path', { d: `M${x + (small ? 78 : 100)} ${y}h12`, stroke: 'var(--model)', 'stroke-width': 3 }, G.key); el('text', { x: x + (small ? 93 : 118), y: y + 4, class: 'strong halo' }, G.key, 'Model'); }
  // ---- the fit at each gauge, step by step, and with and without Florence
  const n = D.steps.length, cols = small ? 2 : 3, rows = 6 / cols, cw = (W - (cols - 1) * 26) / cols, ch = (H - G.split - 26) / rows, lo = -.35;
  G.fits = el('g', { opacity: 0 }, svg); G.cells = gauges.map((g, j) => {
    const x = (j % cols) * (cw + 26), y = G.split + 26 + Math.floor(j / cols) * ch, h = ch - 26, fx = i => x + 4 + i / (n - 1) * (cw - 44), fy = v => y + 14 + (1 - (clamp(v, lo, 1) - lo) / (1 - lo)) * h, e = el('g', {}, G.fits);
    el('text', { x, y: y + 4, class: 'strong' }, e, g.name); el('path', { d: `M${x} ${fy(1)}H${x + cw - 36}`, stroke: 'var(--line)' }, e); el('path', { d: `M${x} ${fy(0)}H${x + cw - 36}`, stroke: 'var(--soft)', 'stroke-dasharray': '2 4' }, e);
    return { g, fx, fy, e, path: el('path', { fill: 'none', stroke: 'var(--model)', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, e), at: el('circle', { r: 4.5, fill: 'var(--model)' }, e), now: el('text', { class: 'strong' }, e), x: x + cw - 32 }; });
  el('text', { x: 0, y: G.split + 8 }, G.fits, small ? 'Fit to the visible year, step by step' : 'Fit to the visible year at each gauge, step by step. Top line: 1. Dashed line: 0.');
  G.both = el('g', { opacity: 0 }, svg); const last = D.steps.at(-1).fit, bx = v => (small ? 104 : 150) + v * (W - (small ? 124 : 190)), bh = (H - G.split - 60) / 6;
  el('text', { x: 0, y: G.split + 8 }, G.both, small ? 'Fit of the finished model, visible year' : 'Fit of the finished model to the visible year');
  [0, .5, 1].forEach(v => { el('path', { d: `M${bx(v)} ${G.split + 22}V${H - 22}`, stroke: 'var(--line)' }, G.both); el('text', { x: bx(v), y: H - 6, 'text-anchor': 'middle' }, G.both, v); });
  G.pairs = gauges.map((g, j) => { const [a, b] = last[g.id], y = G.split + 40 + j * bh; el('text', { x: 0, y: y + 4, class: 'strong' }, G.both, g.name);
    const bar = el('path', { stroke: 'var(--model)', 'stroke-width': 2 }, G.both), w = el('circle', { cx: bx(b), cy: y, r: 5.5, fill: 'var(--paper)', stroke: 'var(--model)', 'stroke-width': 2 }, G.both), f = el('circle', { cx: bx(a), cy: y, r: 6, fill: 'var(--model)' }, G.both);
    if (j === 0) { G.tagW = [bx(b), y]; } return { a: bx(a), b: bx(b), y, bar, w, f }; });
  { const lx = small ? W - 150 : W - 250, y = G.split + (small ? 24 : 8); el('circle', { cx: lx, cy: y - 4, r: 5, fill: 'var(--model)' }, G.both); el('text', { x: lx + 10, y }, G.both, small ? 'With' : 'With Florence'); el('circle', { cx: lx + (small ? 60 : 118), cy: y - 4, r: 4.5, fill: 'var(--paper)', stroke: 'var(--model)', 'stroke-width': 2 }, G.both); el('text', { x: lx + (small ? 70 : 128), y }, G.both, small ? 'Without' : 'Without it'); }
}

// ---- a chart of flow: days of the three years, or quarter hours of the storm
let xr, ym; const X = v => G.L + (v - xr[0]) / (xr[1] - xr[0]) * (G.W - G.L), Y = v => G.B - v / ym * (G.B - G.T);
const curve = (vs, to = Infinity, area) => { const pts = vs.map((v, i) => i <= to && v != null ? [X(i + .5), Y(v)] : null), d = line(pts), on = pts.filter(Boolean); return area && on.length ? `${d}L${on.at(-1)[0]} ${G.B + 4}L${on[0][0]} ${G.B + 4}Z` : d; };
function axes(storm) {
  const g = G.grid; g.textContent = ''; const step = [500, 1000, 2000, 5000, 10000].find(s => ym / s < (G.small ? 4 : 6));
  for (let v = 0; v < ym; v += step) { el('path', { d: `M${G.L} ${Y(v)}H${G.W}`, stroke: 'var(--line)', 'stroke-width': v ? .8 : 1.5 }, g); el('text', { x: G.L - 7, y: Y(v) + 4, 'text-anchor': 'end' }, g, num(v)); }
  const put = (x, s) => { if (x >= G.L - 1 && x < G.W - 30) { el('path', { d: `M${x} ${G.B}v5`, stroke: 'var(--soft)' }, g); el('text', { x: x + 4, y: G.B + 17 }, g, s); } };
  if (storm) for (let q = 0; q < st.observed.length; q++) { const d = new Date(t0 + q * 9e5), h = d.getUTCHours(); if (!d.getUTCMinutes() && h % (G.small ? 12 : 6) === 0) put(X(q), h ? h === 12 ? 'noon' : `${h % 12} ${h < 12 ? 'a.m.' : 'p.m.'}` : `${d.getUTCDate()} Aug`); }
  else { const every = xr[1] - xr[0] > 500 ? 6 : 3; for (let i = 0; i < 36; i += every) { const d = new Date(Date.UTC(2017, 9 + i, 1)); put(X((d - Date.UTC(2017, 9, 1)) / 864e5), d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }) + (i % 12 === 0 || d.getUTCMonth() === 0 ? ' ' + d.getUTCFullYear() : '')); } }
  G.title.textContent = storm ? (G.small ? 'Flow, cfs' : 'Flow in cfs, 1 to 2 August 2018') : (G.small ? 'Outlet, daily peak, cfs' : 'Flow at the outlet, highest of each day, cfs');
}
const tag = (x, y, colour, text, left, dy = -8) => { el('circle', { cx: x, cy: y, r: 5, fill: `var(--${colour})`, stroke: 'var(--paper)', 'stroke-width': 2 }, G.tags); el('text', { x: x + (left ? -10 : 10), y: y + dy, 'text-anchor': left ? 'end' : 'start', class: 'strong halo' }, G.tags, text); };
const along = u => { const p = G.creek, d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const w = clamp(u) * d.at(-1), i = Math.max(1, d.findIndex(v => v >= w)), f = (w - d[i - 1]) / (d[i] - d[i - 1] || 1); return [mix(p[i - 1][0], p[i][0], f), mix(p[i - 1][1], p[i][1], f)]; };

function frame(i, t) {
  const { W, H } = G, small = i > 2 ? 1 : i === 2 ? part(t, 0, .22) : 0, z = mix(1, G.z, small), cy = mix(H / 2, G.mid, small);
  const at = ([x, y]) => [W / 2 + (x - W / 2) * z, cy + (y - H / 2) * z];
  G.map.setAttribute('transform', `translate(${W / 2} ${cy}) scale(${z}) translate(${-W / 2} ${-H / 2})`);
  const build = i === 1 ? t : i > 1 ? 1 : 0;
  G.order.forEach((s, j) => G.subs[s].setAttribute('opacity', part(build, .05 + j * .05, .15 + j * .05)));
  G.reaches.forEach((r, j) => set(r, { opacity: part(build, .6 + (5 - j) * .03, .7 + (5 - j) * .03), 'stroke-width': 5 / z * mix(1, .7, small) }));
  // the gauges: six points, then rings that fill with the fit
  const n = D.steps.length, at5 = i === 5 ? 1 + part(t, .1, .8) * (n - 2) : i > 5 ? n - 1 : i === 4 && t > .7 ? 1 : 0, step = D.steps[Math.round(at5)], ringed = i >= 5 ? 1 : i === 2 ? part(t, .5, .7) : i > 2 ? 1 : 0;
  G.gauges.forEach(({ g, e, at: p, ring, dot, name, fit }, j) => {
    const [x, y] = at(p), v = i === 7 && t > .5 ? g.score : step.fit[g.id][0]; e.setAttribute('transform', `translate(${x} ${y})`); e.setAttribute('opacity', i ? 1 : part(t, .1 + j * .08, .25 + j * .08));
    ring.setAttribute('stroke-dasharray', `${ringed * clamp(v)} 1`); ring.setAttribute('opacity', ringed * clamp(v) > .01 ? 1 : 0); set(dot, { r: mix(5, 3.5, ringed) }); name.textContent = name.dataset.name + (ringed ? `  ${minus(v)}` : ''); fit.setAttribute('opacity', 1 - small); });
  // the chart
  const storm = i === 3 || (i === 4 && t < .42), year = i === 2 || i === 7 || (i === 4 && !storm), show = storm ? (i === 3 ? part(t, 0, .12) : 1 - part(t, .34, .42)) : i === 4 ? part(t, .42, .5) : i === 2 ? part(t, .18, .3) : i === 7 ? part(t, 0, .1) : 0;
  G.chart.setAttribute('opacity', show); G.tags.textContent = ''; G.cover.setAttribute('width', 0); G.up.setAttribute('d', ''); G.pulse.setAttribute('opacity', 0);
  if (storm) {
    xr = [0, st.observed.length]; ym = 5400; axes(true); const q = i === 3 ? part(t, .1, .85) * st.observed.length : Infinity, m = i === 4 ? part(t, .05, .3) : 0, sim = st.first.map((v, k) => mix(v, st.slowed[k], m));
    G.up.setAttribute('d', curve(st.middle, q)); G.obs.setAttribute('d', curve(st.observed, q, true)); G.sim.setAttribute('d', curve(sim, q));
    if (q > pMid) tag(X(pMid + .5), Y(st.middle[pMid]), 'water', G.small ? 'Sardis Road' : `Sardis Road, ${num(S.storm_middle)}`, true, G.small ? 14 : 4); if (q > pOut) tag(X(pOut + .5), Y(st.observed[pOut]), 'water', `Outlet, ${num(S.storm_outlet)}`);
    const pk = top(sim); if (q > pk && m < .1) tag(X(pk + .5), Y(sim[pk]), 'model', `Model at the outlet, ${num(S.storm_first)}`, false, 4);
    if (q !== Infinity) { const u = (q - pMid) / (pOut - pMid), [x, y] = at(along(u)); set(G.pulse, { cx: x, cy: y, r: mix(11, 7.5, clamp(u)), opacity: u > 0 && u < 1.15 ? 1 : 0 }); }
  } else if (year) {
    const open = i === 7 ? part(t, .25, .75) : 0, m = i === 4 ? part(t, .5, .8) : 0, wide = i === 7 ? part(t, .05, .25) : 0; xr = [0, mix(N1, N3, wide)]; ym = i === 2 ? 29000 : i === 4 ? mix(29000, 20000, m) : 13500; axes(false);
    const R = D.seen.runs, sim = i === 2 ? R.first : i === 4 ? R.first.map((v, k) => mix(v, R.slowed[k], m)) : R.last, edge = N1 + open * (N3 - N1), all = i === 7;
    G.obs.setAttribute('d', curve(all ? D.seen.observed.concat(D.unseen.observed) : D.seen.observed, Infinity, true)); G.sim.setAttribute('d', curve(all ? sim.concat(D.unseen.final) : sim, i === 2 ? part(t, .25, .75) * N1 : Infinity));
    if (all) set(G.cover, { x: X(edge), width: Math.max(0, X(N3) - X(edge) + 1) });
    if (i === 2) { const a = top(R.first); if (t > .74) { tag(X(a + .5), Y(R.first[a]), 'model', `Florence in the model, ${num(S.flood_first)}`, true, 4); tag(X(a + .5), Y(D.seen.observed[a]), 'water', `Measured, ${num(S.flood_observed)}`, true, 4); } }
    const said = i === 2 && t > .74 ? minus(S.first_nse) : i === 4 && t > .8 ? S.slowed_nse.toFixed(2) : ''; if (said) el('text', { x: G.L + 12, y: G.T + 26, class: 'big halo' }, G.tags, `Outlet: ${said}`);
    if (all && t > .72) el('text', { x: W - 8, y: G.T + 26, 'text-anchor': 'end', class: 'big halo' }, G.tags, G.small ? D.score.toFixed(2) : `${D.score.toFixed(2)} on the covered years`);
  }
  G.key.setAttribute('opacity', 1);
  G.fits.setAttribute('opacity', i === 5 ? part(t, 0, .1) : i === 6 ? 1 - part(t, 0, .12) : 0);
  if (i === 5 || i === 6) G.cells.forEach(c => { const pts = D.steps.slice(0, Math.floor(at5) + 1).map((s, k) => [c.fx(k), c.fy(s.fit[c.g.id][0])]), v = D.steps[Math.floor(at5)].fit[c.g.id][0]; c.path.setAttribute('d', line(pts)); const p = pts.at(-1); set(c.at, { cx: p[0], cy: p[1] }); c.now.textContent = minus(v); set(c.now, { x: c.x, y: p[1] + 4 }); });
  G.both.setAttribute('opacity', i === 6 ? part(t, .12, .24) : 0);
  if (i === 6) G.pairs.forEach((p, j) => { const u = part(t, .3 + j * .05, .5 + j * .05), x = mix(p.a, p.b, u); set(p.w, { cx: x, opacity: u ? 1 : 0 }); p.bar.setAttribute('d', `M${p.a} ${p.y}H${x}`); });
}
stage(section, draw, frame);
