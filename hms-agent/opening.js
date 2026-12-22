// The opening: every watershed on one map while Hurricane Florence crosses it, then the year shown and the two kept back.
import { $, el, set, clamp, mix, ease, part, still, stage, line } from './lib.js';
const D = await (await fetch('data/region.json')).json();
const section = $('#opening'), box = $('.canvas', section), HOURS = D.rain[0].in.length, DAYS = D.basins[0].seen.length + D.basins[0].unseen.length;
const start = Date.parse(D.storm.start + 'Z') + D.storm.utc_offset_hours * 36e5;
const LOOP = 17000, DRAW = 1800;                      // ms: one passage of the storm; the map drawing itself
let G = {}, now = { i: 0, t: 0 };
const at = (xs, h) => { const k = Math.min(HOURS - 1, Math.floor(h)), a = xs[k] ?? 0, b = xs[Math.min(HOURS - 1, k + 1)] ?? 0; return mix(a, b, h - k); };

function draw() {
  box.textContent = ''; const W = box.clientWidth, H = box.clientHeight, small = W < 600;
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Map of twelve watersheds around Charlotte with rain falling at their gauges, then the flow of each over three years with the last two covered' }, box);
  const hatch = el('pattern', { id: 'hatch-o', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, el('defs', {}, svg));
  el('rect', { width: 9, height: 9, fill: 'var(--cover)' }, hatch); el('path', { d: 'M0 0V9', stroke: 'var(--hatch)', 'stroke-width': 1.5 }, hatch);
  const k = Math.cos(35.3 * Math.PI / 180), all = D.basins.flatMap(b => b.outline).concat(D.rain.map(g => g.at));
  const xs = all.map(p => p[0] * k), ys = all.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const foot = small ? 34 : 56, pad = small ? 10 : 26, s = Math.min((W - 2 * pad - (small ? 0 : 60)) / (x1 - x0), (H - foot - 2 * pad) / (y1 - y0));
  const P = ([lo, la]) => [W / 2 - (small ? 0 : 24) + (lo * k - (x0 + x1) / 2) * s, pad + (H - foot - 2 * pad - (y1 - y0) * s) / 2 + (y1 - la) * s];
  const rows = [...D.basins].sort((a, b) => b.area - a.area), rh = (H - 40) / rows.length, icon = Math.min(rh * .86, small ? 26 : 48), left = small ? 118 : 250;
  const X = d => left + d / DAYS * (W - left);
  G = { W, H, small, basins: [], rain: [] };
  G.cover = el('g', { opacity: 0 }, svg);
  G.charts = el('g', { opacity: 0 }, svg);
  rows.forEach((b, r) => {
    const pts = b.outline.map(P), bx = [Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[0]))], by = [Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[1]))];
    const c = [(bx[0] + bx[1]) / 2, (by[0] + by[1]) / 2], base = 26 + (r + 1) * rh - 3, to = [icon / 2 + 1, base - rh / 2 + 2], z = Math.min(icon / (bx[1] - bx[0]), icon / (by[1] - by[0]));
    const flow = b.seen, top = Math.max(...b.seen), y = v => base - Math.sqrt((v ?? 0) / top) * (rh - 7);
    el('path', { d: `M${left} ${base}H${W}`, stroke: 'var(--line)' }, G.charts);
    const area = el('path', { d: line([[X(0), base], ...flow.map((v, i) => [X(i + .5), y(v)]), [X(flow.length), base]]) + 'Z', fill: 'var(--water)', 'clip-path': 'url(#shown-o)' }, G.charts);
    el('text', { x: icon + 12, y: base - rh / 2 + (small ? 4 : 0), class: 'strong' }, G.charts, small ? b.name.replace(' Creek', '').replace(' River', '').replace('Branch', 'Br.') : b.name);
    if (!small) el('text', { x: icon + 12, y: base - rh / 2 + 16 }, G.charts, `${b.area} sq mi`);
    const g = el('g', {}, svg);
    const ground = el('path', { d: line(pts) + 'Z', fill: 'var(--wood)', stroke: 'var(--contour)', 'stroke-width': 1.4, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }, g);
    const edge = el('path', { d: line(pts) + 'Z', fill: 'none', stroke: 'var(--contour)', 'stroke-width': 1.4, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, g);
    const streams = el('path', { d: b.streams.map(q => line(q.map(P))).join(''), fill: 'none', stroke: 'var(--water)', 'stroke-width': 1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    G.basins.push({ b, g, ground, edge, streams, c, to, z, low: by[1], high: by[0], wide: bx });
  });
  el('rect', { x: left, y: 0, width: 0, height: H }, el('clipPath', { id: 'shown-o' }, svg)); G.shown = $('#shown-o rect', svg); G.X = X; G.left = left;
  const cx = X(D.basins[0].seen.length);
  el('rect', { x: cx, y: 24, width: W - cx, height: H - 40, fill: 'url(#hatch-o)' }, G.cover);
  el('text', { x: (cx + W) / 2, y: H / 2, 'text-anchor': 'middle', class: 'strong', style: 'paint-order:stroke;stroke:var(--cover);stroke-width:10px' }, G.cover, small ? 'Two years, covered' : 'Two years kept from the agent');
  for (let y = 0; y < 3; y++) el('text', { x: X(y * 365) + 2, y: 14 }, G.cover, small ? `Oct ${2017 + y}` : `October ${2017 + y}`);
  if (!small) el('text', { x: left, y: H - 1 }, G.cover, 'Highest flow of each day. Each creek has its own scale, stretched so that small floods show.');
  G.names = el('g', {}, svg);
  // where each name stands beside its watershed: east, west or below it
  const side = { reedy_creek: 'n', mckee_creek: 'e', clear_creek: 'e', goose_creek: 'e', coddle_creek: 'e', clarke_creek: 'e', gar_creek: 'w', west_branch_rocky: 'n', little_sugar: 'n' };
  G.basins.forEach(({ b, c, low, high, wide }) => { if (small && b.area < 20) return; const s = side[b.key] ?? 's';
    el('text', { x: s === 'e' ? wide[1] + 6 : s === 'w' ? wide[0] - 6 : c[0] - (b.key === 'west_branch_rocky' && !small ? 52 : 0), y: s === 's' ? low + 15 : s === 'n' ? high - 7 : c[1] + 4, 'text-anchor': s === 'e' ? 'start' : s === 'w' ? 'end' : 'middle', class: 'halo' }, G.names, b.name.replace(small ? 'West Branch ' : '\0', '')); });
  { const [x, y] = P([-80.8431, 35.2271]); el('path', { d: `M${x - 4} ${y - 4}h8v8h-8z`, fill: 'var(--ink)' }, G.names); el('text', { x: x - 9, y: y + 5, 'text-anchor': 'end', class: 'strong halo' }, G.names, 'Charlotte'); }
  G.wet = el('g', {}, svg);
  D.rain.forEach(g => { const [x, y] = P(g.at); G.rain.push({ g, e: el('circle', { cx: x, cy: y, r: 0, fill: 'var(--water)', 'fill-opacity': .22, stroke: 'var(--water)', 'stroke-opacity': .5 }, G.wet) }); el('circle', { cx: x, cy: y, r: 1.8, fill: 'var(--ink)' }, G.wet); });
  G.clock = el('g', {}, svg);
  G.when = el('text', { x: W / 2, y: H - (small ? 14 : 28), 'text-anchor': 'middle', class: 'strong halo' }, G.clock);
  el('text', { x: W / 2, y: H - (small ? 0 : 10), 'text-anchor': 'middle' }, G.clock, small ? 'Circles: rain in the hour. Streams: flow.' : 'Circle: rain in the hour at a gauge. Stream width: measured flow for the watershed’s size.');
  weather(still.matches ? 14 : 0, 1);
}

// the storm at hour h; `drawn` is how far the map has drawn itself
function weather(h, drawn) {
  G.rain.forEach(({ g, e }) => e.setAttribute('r', drawn * Math.sqrt(at(g.in, h)) * (G.small ? 14 : 30)));
  G.basins.forEach(({ b, streams }) => streams.setAttribute('stroke-width', .8 + Math.sqrt(at(b.storm, h)) * (G.small ? .22 : .38)));
  const d = new Date(start + Math.round(h) * 36e5);
  G.when.textContent = `Hurricane Florence, ${d.getUTCDate()} September 2018, ${d.toLocaleString('en-US', { hour: 'numeric', timeZone: 'UTC' }).replace('AM', 'a.m.').replace('PM', 'p.m.').replace('12 a.m.', 'midnight').replace('12 p.m.', 'noon')}`;
}
let born; const intro = u => G.basins.forEach(({ ground, edge, streams }, j) => {
  const v = clamp(u * 1.6 - j * .05); edge.setAttribute('stroke-dashoffset', 1 - ease(v)); edge.setAttribute('opacity', v < 1 ? 1 : 0); ground.setAttribute('opacity', ease(clamp(v * 2 - 1))); streams.setAttribute('opacity', ease(clamp(v * 2 - 1))); });
function tick(ms) {
  born ??= ms; const age = ms - born;
  if (now.i === 0 && !still.matches && !document.hidden) { intro(clamp(age / DRAW)); weather(clamp((Math.max(0, age - DRAW * .6) % LOOP) / LOOP) * (HOURS - 1), clamp(age / DRAW)); }
  requestAnimationFrame(tick);
}

function frame(i, t) {
  now = { i, t }; const go = i ? part(t, .02, .42) : 0;
  if (i || still.matches) intro(1);
  G.basins.forEach(({ g, c, to, z }, j) => {
    const u = i ? part(t, .02 + j * .008, .36 + j * .008) : 0, s = mix(1, z, u);
    g.setAttribute('transform', `translate(${mix(c[0], to[0], u)} ${mix(c[1], to[1], u)}) scale(${s}) translate(${-c[0]} ${-c[1]})`);
  });
  if (i) G.basins.forEach(({ streams }) => streams.setAttribute('stroke-width', mix(1, 2.6, go)));
  set(G.names, { opacity: 1 - part(go, 0, .3) }); set(G.wet, { opacity: 1 - part(go, 0, .3) }); set(G.clock, { opacity: 1 - part(go, 0, .3) });
  set(G.charts, { opacity: part(go, .6, 1) }); set(G.cover, { opacity: i ? part(t, .5, .65) : 0 });
  G.shown.setAttribute('width', i ? part(t, .3, .62) * (G.X(D.basins[0].seen.length) - G.left) : 0);
}
stage(section, draw, frame); requestAnimationFrame(tick);
