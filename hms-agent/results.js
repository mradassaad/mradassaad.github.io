// The score to beat, the agents compared, and what cost them the score. All figures come from data/results.json.
import { $, $$, el, set, clamp, mix, part, num, line, swarm, stage, say, quoteIn, still } from './lib.js';
const D = await (await fetch('data/results.json')).json();
const two = x => x.toFixed(2), pct = x => Math.round(x * 100) + '%', o = (e, v) => e.setAttribute('opacity', v), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const svgIn = (box, label) => { box.textContent = ''; const w = box.clientWidth, h = box.clientHeight; return [el('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label }, box), w, h, w < 560]; };
const model = Object.fromEntries(D.models.map(m => [m.key, m])), basin = Object.fromEntries(D.basins.map(b => [b.key, b]));
const FULL = { 'haiku-medium': 'Haiku, medium effort', 'sonnet-low': 'Sonnet, low effort', 'sonnet-high': 'Sonnet, high effort', 'opus-high': 'Opus, high effort*' };

// ---- words
const six = new Set(D.common);
const W = D.sweep, lo = W.steps[0], hi = W.steps.find(s => s.share === .9), top = a => Math.max(...a);
const now = D.trials.filter(t => t.model !== 'opus-high'), by = m => now.filter(t => t.loss === m);
const fixed = D.changes.tension.filter(c => c.was < .7);
const day = (iso, d) => Math.round((Date.parse(d + 'T00:00Z') - Date.parse(iso + 'T00:00Z')) / 864e5), feb4 = day('2017-10-01', '2018-02-04');
const f = D.first_shares, f70 = f.filter(x => x < .7).length;
const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], up = D.divided.filter(c => c.after > c.before).length;
const rec = D.changes.threshold.filter(c => c.was >= .1), mid = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const said = {
  opus_six: two(model['opus-high'].common_score), high_six: two(model['sonnet-high'].common_score), recalled: words[D.recalled['opus-high']],
  area: D.script.area, tries: D.script.evaluations, script: two(D.script.score), beat: now.filter(t => t.beat).length, trials: now.length,
  sma: two(mean(by('sma').map(t => t.score))), dc: two(mean(by('dc').map(t => t.score))), sma_n: f.length, half: f.filter(x => x > .45 && x < .55).length, first70: f70 === f.length ? 'All' : `${f70} of the`,
  low: pct(lo.share), low_in: lo.soaked_in.toFixed(1), low_off: lo.ran_off_in.toFixed(1), peak: num(top(W.observed_storm)), low_peak: num(top(lo.storm)),
  high: pct(hi.share), low_score: two(lo.score), high_score: two(hi.score),
  better: fixed.filter(c => c.after > c.before).length, changed: fixed.length, mean_before: two(mean(fixed.map(c => c.before))), mean_after: two(mean(fixed.map(c => c.after))),
  div_n: words[D.divided.length], div_up: words[up], div_down: words[D.divided.length - up],
  rec_n: rec.length, rec_up: rec.filter(c => c.after > c.before).length, rec_before: two(mean(rec.map(c => c.before))), rec_after: two(mean(rec.map(c => c.after))),
  rec_wet: Math.abs(mid(rec.map(c => c.volume_before))) + '%', rec_dry: Math.abs(mid(rec.map(c => c.volume_after))) + '%',
  florence: pct(W.florence_share), flo_model: num(top(lo.florence)), flo_obs: num(top(W.observed_florence)), win_obs: num(W.observed_seen[feb4]), win_model: num(lo.seen[feb4]),
};
for (const id of ['bar', 'compare', 'cost', 'after']) say($('#' + id), said);      // the walkthrough has words of its own
$$('#cost [data-quote]').forEach(e => quoteIn(e, D.quotes[e.dataset.quote]));

// ---- a hydrograph in a box: {x, y, w, h}; series are lists over the same span
function hydro(svg, b, { max, ticks, label, small }) {
  const g = el('g', {}, svg), X = u => b.x + u * b.w, Y = v => b.y + b.h - v / max * b.h;
  for (const v of ticks) { el('path', { d: `M${b.x} ${Y(v)}h${b.w}`, stroke: 'var(--line)', 'stroke-width': v ? .75 : 1.5 }, g); el('text', { x: b.x - 7, y: Y(v) + 4, 'text-anchor': 'end' }, g, num(v)); }
  el('text', { x: b.x, y: b.y - 10, class: 'halo' }, g, label);
  const pts = vs => vs.map((v, i) => v == null ? null : [X(i / (vs.length - 1)), Y(v)]);
  const d = (vs, to = 1) => line(pts(vs).filter((_, i) => i / (vs.length - 1) <= to));
  const obs = el('path', { stroke: 'var(--water)', 'stroke-width': small ? 1.5 : 2, fill: 'none', 'stroke-linejoin': 'round' }, g);
  const area = el('path', { fill: 'var(--water)', 'fill-opacity': .16 }, g);
  const sim = el('path', { stroke: 'var(--model)', 'stroke-width': small ? 1.5 : 2, fill: 'none', 'stroke-linejoin': 'round' }, g);
  const measured = (vs, to = 1) => { const s = d(vs, to); obs.setAttribute('d', s); const last = X(Math.min(to, 1)); area.setAttribute('d', s && !vs.includes(null) ? `${s}L${last} ${Y(0)}L${X(0)} ${Y(0)}Z` : ''); };
  return { g, X, Y, d, obs, sim, measured, tick: (u, s) => { el('path', { d: `M${X(u)} ${Y(0)}v5`, stroke: 'var(--soft)' }, g); el('text', { x: X(u), y: Y(0) + 18, 'text-anchor': u < .04 ? 'start' : 'middle' }, g, s); } };
}
function key(svg, x, y, gap = 92) {
  const g = el('g', {}, svg);
  [['water', 'Measured'], ['model', 'Model']].forEach(([c, s], i) => { el('path', { d: `M${x + i * gap} ${y - 4}h16`, stroke: `var(--${c})`, 'stroke-width': 3 }, g); el('text', { x: x + i * gap + 21, y, class: 'strong halo' }, g, s); });
  return g;
}

// ==== the score to beat
{
  const S = D.script, F = {}, box = $('#bar .canvas'), seen = S.flows, months = [['Oct 2017', 0], ['Jan 2018', 92 / 365], ['Apr', 182 / 365], ['Jul', 273 / 365]];
  const draw = () => {
    const [svg, w, h, small] = svgIn(box, 'Clear Creek as one subbasin, the five values HEC-HMS searches, and the script’s flow beside the measured flow');
    const mapH = h * (small ? .46 : .5), mapW = w * (small ? .46 : .5), k = Math.cos(35.2 * Math.PI / 180);
    const xs = S.outline.map(p => p[0] * k), ys = S.outline.map(p => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), top(xs), Math.min(...ys), top(ys)];
    const s = Math.min((mapW - 20) / (x1 - x0), (mapH - 44) / (y1 - y0)), P = p => [10 + (p[0] * k - x0) * s, mapH - 20 - (p[1] - y0) * s];
    F.map = el('g', {}, svg); F.big = small ? 1.7 : Math.min((w - 30) / mapW, (h - 60) / mapH, 1.65); F.shift = [(w - mapW * F.big) / 2 - (small ? 0 : 34), (h - mapH * F.big) / 2];
    const ring = line(S.outline.map(P)) + 'Z';
    el('path', { d: ring }, el('clipPath', { id: 'clear' }, svg));
    el('path', { d: ring, fill: 'var(--wood)' }, F.map);
    // nearest gauge: the line half way between the two gauges
    const [a, b] = S.rain_gauges.map(g => P(g.at)), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = [b[0] - a[0], b[1] - a[1]], q = [-n[1], n[0]], far = 40;
    F.split = el('g', { 'clip-path': 'url(#clear)' }, F.map);
    el('path', { d: line([[m[0] + q[0] * far, m[1] + q[1] * far], [m[0] - q[0] * far, m[1] - q[1] * far], [m[0] - q[0] * far + n[0] * far, m[1] - q[1] * far + n[1] * far], [m[0] + q[0] * far + n[0] * far, m[1] + q[1] * far + n[1] * far]]) + 'Z', fill: 'var(--water)', 'fill-opacity': .22 }, F.split);
    el('path', { d: line([[m[0] + q[0] * far, m[1] + q[1] * far], [m[0] - q[0] * far, m[1] - q[1] * far]]), stroke: 'var(--ink)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, F.split);
    F.sub = el('path', { d: ring, fill: 'var(--model)', 'fill-opacity': .18 }, F.map);
    F.ring = el('path', { d: ring, fill: 'none', stroke: 'var(--contour)', 'stroke-width': 2, pathLength: 1, 'stroke-dasharray': '1 1' }, F.map);
    F.streams = S.streams.map(r => el('path', { d: line(r.map(P)), fill: 'none', stroke: 'var(--water)', 'stroke-width': 2, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1' }, F.map));
    F.gauges = el('g', {}, F.map);
    S.rain_gauges.forEach((g, i) => { const [x, y] = [a, b][i]; el('circle', { cx: x, cy: y, r: 4.5, fill: 'var(--paper)', stroke: 'var(--ink)', 'stroke-width': 2 }, F.gauges); el('text', { x, y: y + (i ? 20 : -11), 'text-anchor': 'middle', class: 'strong halo' }, F.gauges, small ? pct(g.share) : `Rain gauge, ${pct(g.share)}`); });
    const [gx, gy] = P(S.gauge); el('path', { d: `M${gx} ${gy - 9}l8 14h-16z`, fill: 'var(--water)', stroke: 'var(--paper)', 'stroke-width': 2 }, F.map);
    if (!small) el('text', { x: gx + 12, y: gy + 5, class: 'strong halo' }, F.map, 'Stream gauge');
    // the five values
    const tx = w * (small ? .52 : .6), tw = w - tx - 6, rows = S.searched.length; F.tracks = el('g', {}, svg);
    el('text', { x: tx, y: 12 }, F.tracks, small ? 'Values searched' : 'The five values HEC-HMS searches');
    F.knobs = S.searched.map((v, i) => {
      const y = 44 + i * (mapH - 50) / rows, at = x => tx + (x - v.low) / (v.high - v.low) * tw;
      el('text', { x: tx, y: y - 9, class: 'strong' }, F.tracks, small ? v.name.replace('Coefficient', 'coeff.').replace('Time of Concentration', 'Time of conc.') : v.name);
      el('path', { d: `M${tx} ${y}h${tw}`, stroke: 'var(--line)', 'stroke-width': 3, 'stroke-linecap': 'round' }, F.tracks);
      el('circle', { cx: at(v.first), cy: y, r: 4, fill: 'var(--paper)', stroke: 'var(--soft)', 'stroke-width': 1.5 }, F.tracks);
      return { c: el('circle', { cy: y, r: 6.5, fill: 'var(--model)', stroke: 'var(--paper)', 'stroke-width': 2 }, F.tracks), n: el('text', { x: w - 6, y: y - 9, 'text-anchor': 'end' }, F.tracks), at, v };
    });
    // flow, first year or covered years
    const b2 = { x: small ? 40 : 52, y: mapH + (small ? 34 : 44), w: 0, h: 0 }; b2.w = w - b2.x - 4; b2.h = h - b2.y - 24;
    const o1 = { max: 3500, ticks: small ? [0, 1500, 3000] : [0, 1000, 2000, 3000], small: true };
    F.y1 = hydro(svg, b2, { ...o1, label: small ? 'The first year, cfs' : 'Highest flow of each day in the first year, cfs' }); months.forEach(([s2, u]) => F.y1.tick(u, s2));
    F.y2 = hydro(svg, b2, { ...o1, label: small ? 'The covered years, cfs' : 'Highest flow of each day in the covered years, cfs' }); [['Oct 2018', 0], ['Apr 2019', 182 / 731], ['Oct 2019', 365 / 731], ['Apr 2020', 548 / 731]].forEach(([s2, u]) => F.y2.tick(u, s2));
    F.y1.measured(D.sweep.observed_seen); F.y2.measured(D.sweep.observed_unseen);
    F.key = key(svg, w - (small ? 140 : 190), b2.y - 10, small ? 76 : 100);
    F.score = el('text', { class: 'big halo', x: w - 6, y: b2.y + 26, 'text-anchor': 'end' }, svg, `The script scores ${two(S.score)}`);
  };
  stage($('#bar'), draw, (i, t) => {
    const born = i ? 1 : t, big = i < 2 ? 1 : i === 2 ? 1 - part(t, 0, .22) : 0;
    F.map.setAttribute('transform', `translate(${F.shift[0] * big} ${F.shift[1] * big}) scale(${mix(1, F.big, big)})`);
    F.ring.setAttribute('stroke-dashoffset', 1 - part(born, .05, .55)); F.streams.forEach(p => p.setAttribute('stroke-dashoffset', 1 - part(born, .3, .85)));
    o(F.split, i ? (i === 1 ? part(t, .1, .35) : 1) : 0); o(F.gauges, i ? (i === 1 ? part(t, 0, .2) : 1) : 0); o(F.sub, i === 0 ? 0 : i === 1 ? part(t, 0, .2) : 1);
    o(F.tracks, i < 2 ? 0 : i === 2 ? part(t, .15, .28) : 1);
    const go = i < 2 ? 0 : i === 2 ? part(t, .3, .8) : 1;
    F.knobs.forEach((n, j) => { const u = clamp(go * 1.6 - j * .15), v = mix(n.v.first, n.v.found, u); n.c.setAttribute('cx', n.at(v)); n.n.textContent = v < 1 ? v.toFixed(2) : v.toFixed(1); });
    const first = i < 2 ? 0 : i === 2 ? part(t, .15, .28) : 1 - part(t, 0, .25), later = i === 3 ? part(t, .2, .45) : 0;
    o(F.y1.g, first); o(F.y2.g, later); o(F.key, Math.max(first, later));
    // two real runs: the first guess gives way to the values found
    F.y1.sim.setAttribute('d', F.y1.d(go < .5 ? seen.first_guess.seen : seen.searched.seen)); F.y1.sim.setAttribute('opacity', Math.max(.15, Math.abs(1 - 2 * go)));
    F.y2.sim.setAttribute('d', F.y2.d(seen.searched.unseen, part(t, .35, .75))); o(F.score, i === 3 ? part(t, .72, .85) : 0);
  });
}

// ==== the agents compared
let only = null;
const tip = $('#tip'), describe = t => `${basin[t.basin].name}: ${two(t.score)} (script ${two(basin[t.basin].script)})\n${FULL[t.model]}\nAgent ${span(t.agent_min)}, HEC-HMS ${span(t.hms_min)}, ${span(t.total_min)} in all\n$${t.cost.toFixed(2)}, ${t.runs} runs`;
const span = m => m < 1 ? 'under 1 min' : `${Math.round(m)} min`;
function hover(box, spots) {
  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, d = 16;
    for (const s of spots()) { const q = Math.hypot(s.x - x, s.y - y); if (q < d) { d = q; best = s; } }
    tip.hidden = !best; if (!best) return;
    tip.textContent = best.say; tip.style.left = Math.min(e.clientX + 14, innerWidth - 285) + 'px'; tip.style.top = Math.min(e.clientY + 14, innerHeight - 120) + 'px';
  });
  box.addEventListener('pointerleave', () => tip.hidden = true); addEventListener('scroll', () => tip.hidden = true, { passive: true });
}
const shape = (t, r) => t.model === 'opus-high' ? `M0 ${-r * 1.3}L${r * 1.3} 0L0 ${r * 1.3}L${-r * 1.3} 0Z` : `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const paint = (t, r, parent) => el('path', { d: shape(t, r), ...(t.model === 'opus-high' ? { fill: 'var(--paper)', stroke: t.beat ? 'var(--model)' : 'var(--soft)', 'stroke-width': 1.75 } : { fill: t.beat ? 'var(--model)' : 'var(--soft)', 'fill-opacity': t.beat ? 1 : .5, stroke: 'var(--paper)', 'stroke-width': 1 }) }, parent);
{
  const F = {}, box = $('#compare .canvas'); let at = [];
  const order = [...D.basins].sort((a, b) => b.script - a.script);
  const draw = () => {
    const [svg, w, h, small] = svgIn(box, 'Score of every trial, by model and then by watershed'), r = small ? 3.4 : 5;
    const L = 8, R = w - 12, x = v => mix(L, R, v), foot = h - 22, rowH = (foot - 8) / 4;
    F.axis = [0, .25, .5, .75, 1].map(v => ({ v, l: el('path', { stroke: 'var(--line)' }, svg), t: el('text', { y: h - 4 }, svg, v ? v.toString() : '0') }));
    F.x = { L, R, foot, small, w };
    F.rows = D.models.map((m, i) => {
      const g = el('g', {}, svg), y = 8 + i * rowH, name = `${m.name}, ${m.effort}${m.few ? '*' : ''}`;
      el('text', { x: 0, y: y + 14, class: 'strong halo' }, g, small ? FULL[m.key] : name);
      const c = el('g', {}, svg), n = (s, dy, cls = '') => el('text', { x: 0, y: y + rowH * .5 + dy, class: cls }, c, s);
      const cx = small ? w * .58 : w * .6, cw = w - cx - 4, k = cw / 60, by0 = y + rowH * .5 - 4;
      el('rect', { x: cx, y: by0, width: Math.max(2, m.agent_min * k), height: 10, fill: 'var(--ink)' }, c);
      el('rect', { x: cx + Math.max(2, m.agent_min * k) + 2, y: by0, width: m.hms_min * k, height: 10, fill: 'var(--contour)' }, c);
      set(n(`$${m.cost.toFixed(2)}, ${span(m.total_min)} in all`, -14, 'strong'), { x: cx }); set(n(small ? `${span(m.agent_min)} + ${span(m.hms_min)}` : `agent ${span(m.agent_min)}, HEC-HMS ${span(m.hms_min)}`, 26), { x: cx });
      return { g, c, m, mid: y + rowH * .58, mean: el('g', {}, svg), y };
    });
    F.rows.forEach(q => { el('path', { d: `M0 ${-rowH * .27}v${rowH * .54}`, stroke: 'var(--ink)', 'stroke-width': 2 }, q.mean); el('text', { x: 6, y: -rowH * .27 + 6, class: 'big halo' }, q.mean, two(q.m.score)); });
    F.head = el('text', { x: small ? w * .58 : w * .6, y: 4, class: 'halo' }, svg, small ? 'Agent + HEC-HMS time' : 'Typical trial (median)');
    const bh = (foot - 14) / order.length, name = small ? 104 : 210;
    F.basins = order.map((b, i) => {
      const g = el('g', {}, svg), y = 14 + bh * (i + .5), k = Math.cos(35.2 * Math.PI / 180), xs = b.outline.map(p => p[0] * k), ys = b.outline.map(p => p[1]), s = Math.min(bh - 8, 34) / Math.max(top(xs) - Math.min(...xs), top(ys) - Math.min(...ys));
      if (!small) el('path', { d: line(b.outline.map(p => [name - 26 + (p[0] * k - (top(xs) + Math.min(...xs)) / 2) * s, y - (p[1] - (top(ys) + Math.min(...ys)) / 2) * s])) + 'Z', fill: 'var(--wood)', stroke: 'var(--contour)', 'stroke-width': 1 }, g);
      el('text', { x: 0, y: y + 4, class: 'strong' }, g, small ? b.name.replace(' Creek', '').replace(' River', '').replace('West Branch', 'W. Branch') : b.name);
      const bx = mix(name + 10, R, b.script); el('path', { d: `M${name + 10} ${y + bh / 2}H${R}`, stroke: 'var(--line)', 'stroke-width': .75 }, g);
      el('path', { d: `M${bx} ${y - bh * .4}v${bh * .8}`, stroke: 'var(--ink)', 'stroke-width': 3 }, g);
      if (!i) el('text', { x: bx, y: y - bh * .4 - 3, 'text-anchor': 'middle', class: 'strong halo' }, g, small ? 'Script' : 'Script’s score');
      return { g, y, key: b.key };
    });
    F.x.bl = name + 10;
    const lay = (rows, keyOf, xx, room) => { const out = []; for (const q of rows) { const own = D.trials.map((t, j) => [t, j]).filter(([t]) => keyOf(t) === q.key), s = swarm(own.map(([t]) => xx(t.score)), r, room); own.forEach(([, j], k) => out[j] = [s[k].x, (q.mid ?? q.y) + s[k].dy]); } return out; };
    F.A = lay(F.rows.map(q => ({ key: q.m.key, mid: q.mid })), t => t.model, x, rowH * .3);
    F.half = v => mix(L, w * (small ? .5 : .54), v);
    F.B = lay(F.rows.map(q => ({ key: q.m.key, mid: q.mid })), t => t.model, F.half, rowH * .3);
    F.C = lay(F.basins, t => t.basin, v => mix(name + 10, R, v), bh * .38);
    F.dots = D.trials.map(t => paint(t, r, svg)); F.rows.forEach(q => svg.append(q.mean));
  };
  stage($('#compare'), draw, (i, t) => {
    const s = i === 1 ? part(t, .1, .4) : i === 2 ? 1 - part(t, 0, .2) : 0, a = i === 2 ? part(t, .1, .4) : i > 2 ? 1 : 0, b = i === 3 ? part(t, .05, .45) : 0;     // s: only the six watersheds Opus ran
    at = D.trials.map((q, j) => { const lag = (j % 13) / 13 * .3, u = clamp(b * 1.3 - lag); return [mix(mix(F.A[j][0], F.B[j][0], a), F.C[j][0], u), mix(mix(F.A[j][1], F.B[j][1], a), F.C[j][1], u)]; });
    F.dots.forEach((d, j) => { const born = i ? 1 : part(t, .05 + (j / F.dots.length) * .4, .15 + (j / F.dots.length) * .4), off = only && i === 3 && D.trials[j].model !== only; d.setAttribute('transform', `translate(${at[j][0].toFixed(1)} ${at[j][1].toFixed(1)}) scale(${born})`); o(d, off ? .08 : six.has(D.trials[j].basin) ? 1 : mix(1, .1, s)); });
    F.rows.forEach(q => { o(q.g, 1 - part(b, 0, .3)); o(q.c, (i === 2 ? part(t, .3, .55) : i > 2 ? 1 : 0) * (1 - part(b, 0, .3))); const v = mix(q.m.score, q.m.common_score, s), xx = mix(mix(F.x.L, F.x.R, v), F.half(v), a); q.mean.lastChild.textContent = two(v); q.mean.setAttribute('transform', `translate(${xx} ${q.mid})`); o(q.mean, (i ? 1 : part(t, .55, .75)) * (1 - part(b, 0, .3))); });
    o(F.head, (i === 2 ? part(t, .3, .55) : 0));
    F.basins.forEach(q => o(q.g, part(b, .3, .8)));
    F.axis.forEach(q => { const xx = mix(mix(mix(F.x.L, F.x.R, q.v), F.half(q.v), a), mix(F.x.bl, F.x.R, q.v), b); q.l.setAttribute('d', `M${xx} 0V${F.x.foot}`); set(q.t, { x: xx, 'text-anchor': q.v === 1 ? 'end' : q.v ? 'middle' : 'start' }); });
  });
  hover(box, () => at.map(([x, y], j) => ({ x, y, say: describe(D.trials[j]) })));
  const pick = $('.pick');
  [[null, 'All'], ...D.models.map(m => [m.key, FULL[m.key].replace(' effort', '')])].forEach(([k, s]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.setAttribute('aria-pressed', k === only);
    b.onclick = () => { only = k; $$('button', pick).forEach(q => q.setAttribute('aria-pressed', q === b)); dispatchEvent(new Event('scroll')); }; pick.append(b);
  });
}

// ==== what cost them the score
{
  const F = {}, box = $('#cost .canvas'), sma = by('sma'), dc = by('dc'), all = [...sma, ...dc]; let spots = [];
  const pairs = [...fixed].sort((a, b) => b.after - a.after);
  const draw = () => {
    const [svg, w, h, small] = svgIn(box, 'How one soil value changed the flood and the score'), r = small ? 3.4 : 5; F.w = w; F.h = h; F.small = small;
    // 0: the two methods
    F.two = el('g', {}, svg); const foot = h - 24, x = v => mix(8, w - 12, v);
    [0, .25, .5, .75, 1].forEach(v => { el('path', { d: `M${x(v)} 0V${foot}`, stroke: 'var(--line)' }, F.two); el('text', { x: x(v), y: h - 4, 'text-anchor': v === 1 ? 'end' : v ? 'middle' : 'start' }, F.two, String(v)); });
    F.dots = []; [[sma, 'Soil Moisture Accounting', .28], [dc, 'Deficit and Constant', .74]].forEach(([list, name, k]) => {
      const y = foot * k, s = swarm(list.map(t => x(t.score)), r, foot * .19), m = x(mean(list.map(t => t.score)));
      list.forEach((t, j) => { const e = paint(t, r, F.two); e.setAttribute('transform', `translate(${s[j].x} ${y + s[j].dy})`); F.dots.push({ x: s[j].x, y: y + s[j].dy, say: describe(t) }); });
      el('path', { d: `M${m} ${y - foot * .17}v${foot * .34}`, stroke: 'var(--ink)', 'stroke-width': 2 }, F.two); el('text', { x: m + 7, y: y - foot * .17 + 8, class: 'big halo' }, F.two, two(mean(list.map(t => t.score))));
      el('text', { x: 0, y: y - foot * .2, class: 'strong halo' }, F.two, name);
    });
    // 1 to 3: the soil column and the storm beside it
    F.soil = el('g', {}, svg); const cw = small ? w * .27 : Math.min(190, w * .24), cx = small ? 4 : 10, cy = small ? 40 : 60, ch = h - cy - (small ? 26 : 46);
    F.c = { cx, cy, cw, ch, y: q => cy + ch * (1 - q / W.storage_in) };
    el('rect', { x: cx, y: cy, width: cw, height: ch, fill: 'var(--wood)' }, F.soil);
    F.water = el('rect', { x: cx, width: cw, fill: 'var(--water)', 'fill-opacity': .6 }, F.soil);
    F.drain = el('g', { stroke: 'var(--water)', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }, F.soil);
    el('path', { d: `M${cx} ${cy}V${cy + ch}H${cx + cw}V${cy}`, fill: 'none', stroke: 'var(--contour)', 'stroke-width': 3 }, F.soil);
    F.tl = el('path', { stroke: 'var(--model)', 'stroke-width': 3 }, F.soil);
    F.t1 = el('text', { x: cx + cw + 8, class: 'strong halo' }, F.soil); F.t2 = el('text', { x: cx + cw + 8, class: 'halo' }, F.soil);
    F.above = el('text', { x: cx + cw / 2, 'text-anchor': 'middle', class: 'strong' }, F.soil, 'drains'); F.below = el('text', { x: cx + cw / 2, 'text-anchor': 'middle', class: 'strong' }, F.soil, 'stays');
    F.capt = el('text', { x: cx, y: cy - 10 }, F.soil, small ? 'Water in the soil' : `Water in the soil, ${W.storage_in} in when full`);
    F.rainfall = Array.from({ length: 16 }, (_, j) => el('path', { d: 'M0 0l-2 9', stroke: 'var(--water)', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, F.soil));
    F.over = el('g', { stroke: 'var(--water)', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, F.soil);
    F.began = el('g', {}, svg); const gx = cx + cw + (small ? 100 : 170), room = w - gx - 8, gr = small ? 3.4 : 5.5, sorted = [...f].sort((a, b) => a - b), rowsAt = {};
    F.start = sorted.map(v => { const q = Math.round(v * ch / (2 * gr + 2)); const n = rowsAt[q] = (rowsAt[q] ?? -1) + 1; return el('circle', { 'data-row': q, 'data-n': n, cy: cy + ch - q * (2 * gr + 2), r: gr, fill: 'var(--model)', 'fill-opacity': .75 }, F.began); });
    F.start.forEach(e => e.setAttribute('cx', gx + e.dataset.n * Math.min(2 * gr + 2, room / Math.max(1, rowsAt[e.dataset.row]))));
    el('text', { x: gx - gr, y: cy - 10, class: 'strong' }, F.began, small ? 'Where trials began' : `Where each of the ${f.length} trials first put the line`);
    [0, .25, .5, .75, 1].forEach(v => el('text', { x: gx - 18, y: cy + ch * (1 - v) + 4, 'text-anchor': 'end' }, F.began, pct(v)));
    const hx = cx + cw + (small ? 48 : 100), hb = { x: hx, y: cy + (small ? 46 : 60), w: w - hx - 4, h: ch - (small ? 46 : 60) - (small ? 0 : 0) };
    F.storm = el('g', {}, svg); F.H = hydro(F.storm, hb, { max: small ? 2700 : 2000, ticks: small ? [0, 1000, 2000] : [0, 500, 1000, 1500, 2000], label: small ? 'Flow, 5–8 Feb 2020, cfs' : 'Flow at the gauge, 5 to 8 February 2020, cfs' });
    F.H.tick(0, '5 Feb'); F.H.tick(17 / 60, '6 Feb'); F.H.tick(41 / 60, '7 Feb');                    // midnight in Charlotte, five hours from UTC
    F.ghost = W.steps.map(s => el('path', { d: F.H.d(s.storm), stroke: 'var(--model)', 'stroke-opacity': .3, 'stroke-width': 1, fill: 'none' }, F.storm));
    F.H.g.append(...[]); key(F.storm, hb.x, cy - 10 + (small ? 8 : 6), small ? 78 : 100);
    F.read = el('text', { class: 'big halo', x: w - 4, y: cy + (small ? 62 : 88), 'text-anchor': 'end' }, F.storm); F.read2 = el('text', { class: 'halo', x: w - 4, y: cy + (small ? 78 : 108), 'text-anchor': 'end' }, F.storm, 'on the covered years');
    // 4: every such trial, before and after
    F.pairs = el('g', {}, svg); const px = v => mix(small ? 86 : 190, w - 14, v), ph = (foot - 34) / pairs.length;
    [0, .25, .5, .75, 1].forEach(v => { el('path', { d: `M${px(v)} 26V${foot}`, stroke: 'var(--line)' }, F.pairs); el('text', { x: px(v), y: h - 4, 'text-anchor': 'middle' }, F.pairs, String(v)); });
    el('circle', { cx: px(0) + 5, cy: 9, r: 4.5, fill: 'var(--paper)', stroke: 'var(--soft)', 'stroke-width': 2 }, F.pairs); el('text', { x: px(0) + 15, y: 13 }, F.pairs, small ? 'Agent’s' : 'As the agent left it');
    const k2 = px(0) + (small ? 72 : 170); el('circle', { cx: k2, cy: 9, r: 5.5, fill: 'var(--model)' }, F.pairs); el('text', { x: k2 + 11, y: 13 }, F.pairs, 'Tension storage at 90%');
    F.pr = pairs.map((c, i) => { const y = 34 + ph * (i + .5); const n = basin[c.basin].name; el('text', { x: 0, y: y + 4, style: ph < 15 ? 'font-size:11px' : '' }, F.pairs, small ? n.replace(' Creek', '').replace(' River', '').replace('West Branch', 'W. Br.') : n);
      const l = el('path', { stroke: c.after > c.before ? 'var(--model)' : 'var(--ink)', 'stroke-width': 2, 'stroke-opacity': .55 }, F.pairs); el('circle', { cx: px(c.before), cy: y, r: Math.min(4.5, ph * .36), fill: 'var(--paper)', stroke: 'var(--soft)', 'stroke-width': 2 }, F.pairs);
      return { l, d: el('circle', { cy: y, r: Math.min(5.5, ph * .42), fill: 'var(--model)', stroke: 'var(--paper)', 'stroke-width': 1 }, F.pairs), y, c, x: px }; });
    // 5: the fit they could see against the score they could not
    F.cross = el('g', {}, svg); const b = { x: 40, y: 30, w: w - 54, h: h - 82 }, X = v => b.x + v * b.w, Y = v => b.y + b.h * (1 - v);
    [0, .25, .5, .75, 1].forEach(v => { el('path', { d: `M${b.x} ${Y(v)}h${b.w}`, stroke: 'var(--line)', 'stroke-width': v ? .75 : 1.5 }, F.cross); el('text', { x: b.x - 8, y: Y(v) + 4, 'text-anchor': 'end' }, F.cross, String(v)); el('text', { x: X(v), y: b.y + b.h + 20, 'text-anchor': v === 1 ? 'end' : 'middle' }, F.cross, pct(v)); });
    el('text', { x: b.x + b.w / 2, y: h - 8, 'text-anchor': 'middle' }, F.cross, 'Tension storage, as a share of soil storage'); el('text', { x: b.x, y: 14 }, F.cross, 'Fit (Nash-Sutcliffe efficiency)');
    F.lines = [['seen_nse', 'water', small ? 'Visible year' : 'Fit to the year they could see', -14], ['score', 'model', small ? 'Covered years' : 'Score on the covered years', 24]].map(([k, c, s, dy]) => {
      const pts = W.steps.map(q => [X(q.share), Y(q[k])]), g = el('g', {}, F.cross), p = el('path', { d: line(pts), fill: 'none', stroke: `var(--${c})`, 'stroke-width': 3, pathLength: 1, 'stroke-dasharray': '1 1' }, g);
      const ds = pts.map(q => el('circle', { cx: q[0], cy: q[1], r: 5, fill: `var(--${c})`, stroke: 'var(--paper)', 'stroke-width': 2 }, g)); el('text', { x: pts[0][0] + 6, y: pts[0][1] + dy, class: 'strong halo' }, g, s); return { p, ds }; });
    // 6, 7: the visible year
    F.year = el('g', {}, svg); const yb = { x: small ? 40 : 52, y: 34, w: 0, h: h - 62 }; yb.w = w - yb.x - 4;
    F.yb = yb; F.yearIn = el('g', {}, F.year);
  };
  // the year is drawn again as it zooms from the whole of it to its winter
  const year = (i, t) => {
    F.yearIn.textContent = ''; const z = i === 7 ? part(t, 0, .4) : 0, a = Math.round(mix(0, 85, z)), e = Math.round(mix(365, 160, z)), max = mix(2000, 800, z), step = max > 1200 ? 500 : 200;
    const Hh = hydro(F.yearIn, F.yb, { max, ticks: Array.from({ length: Math.floor(max / step) + 1 }, (_, k) => k * step), label: F.small ? 'Daily peak flow, first year, cfs' : 'Highest flow of each day in the first year, cfs' });
    ['2017-10-01', '2018-01-01', '2018-02-01', '2018-03-01', '2018-04-01', '2018-07-01'].forEach(d => { const u = (day('2017-10-01', d) - a) / (e - 1 - a), m = +d.slice(5, 7); if (u >= 0 && u < .97 && (z > .5 || ![2, 3].includes(m))) Hh.tick(u, new Date(d + 'T00:00Z').toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })); });
    const draw = i === 6 ? part(t, .05, .6) : 1; Hh.measured(W.observed_seen.slice(a, e), draw); Hh.sim.setAttribute('d', Hh.d(lo.seen.slice(a, e), draw)); key(F.yearIn, F.w - (F.small ? 140 : 190), 14, F.small ? 76 : 100);
    const mark = (d, s, alpha, end) => { const k = day('2017-10-01', d), u = (k - a) / (e - 1 - a); if (u < 0 || u > 1) return; const x = Hh.X(u), y = Hh.Y(W.observed_seen[k]); const g = el('g', { opacity: alpha }, F.yearIn); el('text', { x: end ? x - 12 : x + 9, y: y + 6, 'text-anchor': end ? 'end' : 'start', class: 'strong halo' }, g, s); };
    if (i === 6) mark('2018-09-16', 'Hurricane Florence', part(t, .6, .75), true); else mark('2018-02-04', '4 February', part(t, .4, .6));
  };
  stage($('#cost'), draw, (i, t) => {
    const fade = (g, a, b) => { const v = i === a - 1 ? 0 : i < a ? 0 : i > b ? 0 : (i === a && a ? part(t, 0, .14) : 1) * (i === b && b < 7 ? 1 - part(t, .9, 1) : 1); o(g, v); g.style.display = v ? '' : 'none'; };
    fade(F.two, 0, 0); fade(F.soil, 1, 3); fade(F.began, 1, 1); if (i === 1) F.start.forEach((e, j) => o(e, part(t, .5 + j / f.length * .3, .55 + j / f.length * .3))); fade(F.storm, 2, 3); fade(F.pairs, 4, 4); fade(F.cross, 5, 5); fade(F.year, 6, 7);
    spots = i === 0 ? F.dots : i === 4 ? F.pr.map(q => ({ x: q.x(q.c.after), y: q.y, say: `${basin[q.c.basin].name}, ${FULL[q.c.model]}\nTension storage ${pct(q.c.was)}, raised to 90%\nScore ${two(q.c.before)}, then ${two(q.c.after)}` })) : [];
    if (i >= 1 && i <= 3) {
      const at = i < 3 ? 0 : Math.min(W.steps.findIndex(s => s.share === .9), Math.floor(part(t, .1, .7) * 5.999)), s = W.steps[at], n = s.soil_in.length - 1;
      const time = i === 1 ? 0 : i === 2 ? part(t, .15, .75) : 1, c = F.c, line1 = s.share * W.storage_in;
      // in the first of these the level is set by hand, to show what the line does; from then on it is the program's
      const show = i === 1 ? mix(.5, W.storage_in * .8, part(t, .1, .5)) - part(t, .55, .85) * (W.storage_in * .8 - W.storage_in * .55) : s.soil_in[i === 3 ? 0 : Math.round(time * n)], tens = i === 1 ? W.storage_in * .55 : line1;
      set(F.water, { y: c.y(show), height: c.cy + c.ch - c.y(show) }); F.tl.setAttribute('d', `M${c.cx - 6} ${c.y(tens)}H${c.cx + c.cw + 6}`);
      F.t1.setAttribute('y', c.y(tens) + 4); F.t1.textContent = i === 1 ? (F.small ? '' : 'Tension storage') : pct(s.share); F.t2.setAttribute('y', c.y(tens) + 20); F.t2.textContent = i === 1 && !F.small ? 'below this line' : '';
      set(F.above, { y: (c.y(W.storage_in) + c.y(tens)) / 2 + 4, opacity: i === 1 ? 1 : 0 }); set(F.below, { y: (c.y(0) + c.y(tens)) / 2 + 4, opacity: i === 1 ? 1 : 0 });
      F.capt.textContent = i === 3 ? (F.small ? 'Before the storm' : 'Water in the soil before the storm') : F.small ? 'Water in the soil' : `Water in the soil, ${W.storage_in} in when full`;
      F.drain.textContent = ''; if (i === 1 && t > .55 && t < .86) for (let k = 0; k < 4; k++) el('path', { d: `M${c.cx + c.cw * (k + 1) / 5} ${c.cy + c.ch + 6}v12` }, F.drain);
      const wet = i === 1 ? t > .1 && t < .5 : i === 2 && W.storm_rain_in[Math.round(time * n)] > 0;
      F.rainfall.forEach((e, j) => { o(e, wet ? 1 : 0); e.setAttribute('transform', `translate(${c.cx + 6 + (j * .618 % 1) * (c.cw - 8)} ${c.cy - 2 + ((j * .37 + t * 14) % 1) * 24})`); });
      F.H.measured(W.observed_storm, i === 3 ? 1 : time); F.H.sim.setAttribute('d', F.H.d(s.storm, i === 3 ? 1 : time));
      F.ghost.forEach((e, k) => o(e, i === 3 && k < at ? 1 : 0)); F.read.textContent = i === 3 ? two(s.score) : ''; o(F.read2, i === 3 ? 1 : 0);
    }
    if (i === 4) F.pr.forEach((q, j) => { const u = part(t, .1 + j / F.pr.length * .4, .35 + j / F.pr.length * .4), x = mix(q.x(q.c.before), q.x(q.c.after), u); q.d.setAttribute('cx', x); o(q.d, u ? 1 : 0); q.l.setAttribute('d', `M${q.x(q.c.before)} ${q.y}H${x}`); });
    if (i === 5) F.lines.forEach((l, j) => { const u = part(t, .1 + j * .3, .45 + j * .3); l.p.setAttribute('stroke-dashoffset', 1 - u); l.ds.forEach((d, k) => o(d, u > 0 && u >= (W.steps[k].share - W.steps[0].share) / (W.steps.at(-1).share - W.steps[0].share) ? 1 : 0)); });
    if (i >= 6) year(i, t);
  });
  hover(box, () => spots);
}

// ---- the table
{
  const t = $('#trials'); t.innerHTML = '<thead><tr><th>Watershed</th><th>Agent</th><th>Score</th><th>Script</th><th>Agent time</th><th>HEC-HMS time</th><th>Total</th><th>Cost</th></tr></thead>'; const b = t.createTBody();
  [...D.trials].sort((p, q) => p.basin.localeCompare(q.basin) || q.score - p.score).forEach(q => { const r = b.insertRow(); [basin[q.basin].name, FULL[q.model], two(q.score), two(basin[q.basin].script), span(q.agent_min), span(q.hms_min), span(q.total_min), '$' + q.cost.toFixed(2)].forEach(v => r.insertCell().textContent = v); });
}
