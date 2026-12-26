const D = await (await fetch('data.json')).json(), $ = q => document.querySelector(q);
const N = 'http://www.w3.org/2000/svg', fmt = v => Math.round(v).toLocaleString('en-US'), sign = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
function el(svg, tag, at, text) { const e = document.createElementNS(N, tag); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; svg.append(e); return e; }
function hatch(svg, color) {
  const id = svg.id + color.slice(1); if (document.getElementById(id)) return `url(#${id})`;
  const p = el(svg, 'pattern', {id, width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)'});
  p.append(el(svg, 'rect', {width: 7, height: 7, fill: color, opacity: .28}), el(svg, 'rect', {width: 3.2, height: 7, fill: color})); return `url(#${id})`;
}
function bars(id, rows, series, o) {
  const s = $(id), W = o.w || 470, H = 250, T = 22, B = 28; s.setAttribute('viewBox', `0 0 ${W} ${H + (o.partial ? 14 : 0)}`); s.setAttribute('aria-label', o.label);
  const max = o.max, min = o.min || 0, y = v => T + (H - T - B) * (max - v) / (max - min), step = W / rows.length;
  rows.forEach((r, i) => {
    const x = i * step; let up = 0, down = 0;
    series.forEach((f, j) => {
      const v = f.get(r), n = o.side ? series.length : 1, w = step * .74 / n, X = x + step * .13 + (o.side ? j * w : 0);
      const a = o.side ? 0 : v >= 0 ? up : down, b = a + v; if (!o.side) v >= 0 ? up = b : down = b;
      if (v) el(s, 'rect', {x: X, width: w - (o.side ? 1.5 : 0), y: Math.min(y(a), y(b)), height: Math.abs(y(a) - y(b)), fill: o.partial && o.partial(r) ? hatch(s, f.color) : f.color, rx: 1.5});
      if (o.side && v) el(s, 'text', {x: X + w / 2, y: y(v) - 5, 'text-anchor': 'middle'}, v);
    });
    if (!o.side) el(s, 'text', {x: x + step / 2, y: y(up) - 5, 'text-anchor': 'middle'}, o.value(r));
    el(s, 'text', {x: x + step / 2, y: H - 6, 'text-anchor': 'middle'}, o.name(r));
    if (o.partial && o.partial(r)) el(s, 'text', {x: W, y: H + 10, 'text-anchor': 'end', style: 'font-weight:600'}, 'Jan.–July only');
  });
  el(s, 'line', {x1: 0, x2: W, y1: y(0), y2: y(0), stroke: '#102750', 'stroke-width': 1.2});
  if (o.mark != null) { const X = o.mark * step; el(s, 'line', {x1: X, x2: X, y1: 4, y2: y(0), stroke: '#d9660a', 'stroke-width': 2, 'stroke-dasharray': '5 4'}); el(s, 'text', {x: X + 8, y: 15, fill: '#b04f00', style: 'fill:#a84c00;font-weight:600'}, 'Affordable units required'); }
}
const yr = r => '’' + String(r.year).slice(2), partial = r => r.year === 2026, last = D.years.at(-1);
bars('#mid', D.years, [{get: r => r.mid_size_projects, color: '#003da5'}], {max: 19, name: yr, partial, value: r => r.mid_size_projects, label: `Projects with 4 to 49 housing units: between 1 and 8 a year from 2016 to 2025, then ${last.mid_size_projects} in part of 2026`});
bars('#net', D.years, [{get: r => r.net_units_large, color: '#003da5'}, {get: r => r.net_units - r.net_units_large, color: '#d9660a'}], {max: 950, min: -100, name: yr, partial, value: r => r.net_units, label: `Net housing units added each year, from 831 in 2016 to 62 in 2025 and ${last.net_units} in part of 2026`});
bars('#sizes', D.sizes, [{get: r => r.before, color: '#a9b1bd'}, {get: r => r.after, color: '#003da5'}], {w: innerWidth < 700 ? 540 : 1000, side: true, max: 11, mark: 6, name: r => `${r.thousand}–${r.thousand + 1}`, label: 'Since February 10, 2025, eleven buildings are between 9,000 and 9,999 square feet and one is between 10,000 and 10,999'});
