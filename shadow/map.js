'use strict';
const palette = {
  ink: '#203752',
  existing: '#71829d',
  added: '#ee6938',
  removed: '#0f9c93',
  proposal: '#183f62',
  edge: '#19694f',
  unknown: '#e3c999',
  old: '#536980',
};
function makeMap(E, city) {
  const streets = city.streets.map((o) => ({ ...o, ...E.bounds([[o.line]]) }));
  const layers = [
    city.parcels,
    city.parks,
    city.roads.map((polys) => ({ polys })),
    city.water.map((polys) => ({ polys })),
  ];
  layers.forEach((a) => a.forEach(E.prep));
  function fit(q, w, h, factor = 1.46) {
    const [x, y] = E.center(q);
    return {
      x,
      y,
      scale: Math.min(w / Math.max(210, q.r - q.l), h / Math.max(210, q.t - q.b)) / factor,
    };
  }
  function render(
    canvas,
    w,
    h,
    dpr,
    view,
    model,
    cfg,
    mode,
    s,
    study,
    day,
    sketch = [],
    compact = false,
  ) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d'),
      scale = view.scale;
    const X = (x) => w / 2 + (x - view.x) * scale,
      Y = (y) => h / 2 - (y - view.y) * scale;
    const q = {
      l: view.x - w / (2 * scale),
      r: view.x + w / (2 * scale),
      b: view.y - h / (2 * scale),
      t: view.y + h / (2 * scale),
    };
    const visible = (o) => E.intersects(q, o);
    ctx.scale(dpr, dpr);
    ctx.lineJoin = 'round';
    function trace(c, r, close = true) {
      c.moveTo(X(r[0]), Y(r[1]));
      for (let i = 2; i < r.length; i += 2) c.lineTo(X(r[i]), Y(r[i + 1]));
      if (close) c.closePath();
    }
    function poly(c, polys, fill, stroke, width = 1) {
      for (const p of polys) {
        c.beginPath();
        for (const r of p) trace(c, r);
        if (fill) {
          c.fillStyle = fill;
          c.fill('evenodd');
        }
        if (stroke) {
          c.lineWidth = width;
          c.strokeStyle = stroke;
          c.stroke();
        }
      }
    }
    ctx.fillStyle = '#f4f0e5';
    ctx.fillRect(0, 0, w, h);
    for (const a of layers[1]) if (visible(a)) poly(ctx, a.polys, '#c8dec6');
    for (const a of layers[0]) if (visible(a)) poly(ctx, a.polys, null, '#d2cdbf', 0.7);
    for (const a of layers[2]) if (visible(a)) poly(ctx, a.polys, '#fffdfa');
    for (const a of layers[3]) if (visible(a)) poly(ctx, a.polys, '#c6dfe8');
    const target = cfg.target;
    poly(ctx, target.polys, '#85cd9c66');
    const common = model.context.filter(visible);
    const base = mode === 'old',
      lower = mode === 'alt',
      delta = mode === 'diff',
      cumulative = mode === 'hours';
    // Opaque masks use the base plus every swept edge, including interior rings.
    // Boolean differences compare common exposed ground only. Measurements use
    // independent point-to-sun rays and never rely on raster colors.
    if (!cumulative && s.altitude > 0) {
      function buffer() {
        const a = document.createElement('canvas');
        a.width = canvas.width;
        a.height = canvas.height;
        const c = a.getContext('2d');
        c.scale(dpr, dpr);
        return c;
      }
      function sweep(c, a) {
        if (!(a.h > 0)) return;
        const dx = s.dx * a.h,
          dy = s.dy * a.h;
        if (
          a.r + Math.max(0, dx) < q.l ||
          a.l + Math.min(0, dx) > q.r ||
          a.t + Math.max(0, dy) < q.b ||
          a.b + Math.min(0, dy) > q.t
        )
          return;
        poly(c, a.polys, 'black');
        const u = dx * scale,
          v = -dy * scale;
        c.beginPath();
        for (const p of a.polys)
          for (const r of p)
            for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
              const x = X(r[j]),
                y = Y(r[j + 1]),
                a = X(r[i]),
                b = Y(r[i + 1]);
              // Orient every projected quad the same way so overlapping faces add.
              c.moveTo(x, y);
              if ((a - x) * v - (b - y) * u > 0) {
                c.lineTo(a, b);
                c.lineTo(a + u, b + v);
                c.lineTo(x + u, y + v);
              } else {
                c.lineTo(x + u, y + v);
                c.lineTo(a + u, b + v);
                c.lineTo(a, b);
              }
              c.closePath();
            }
        c.fillStyle = 'black';
        c.fill();
      }
      function blend(c, color, opacity) {
        c.globalCompositeOperation = 'source-in';
        c.fillStyle = color;
        c.fillRect(0, 0, w, h);
        ctx.globalAlpha = opacity;
        ctx.drawImage(c.canvas, 0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      const shade = buffer();
      for (const o of model.context) sweep(shade, o);
      if (delta) {
        const mask = buffer(),
          added = buffer(),
          removed = buffer();
        for (const o of model.old) sweep(mask, o);
        for (const o of model.add) sweep(added, o);
        removed.drawImage(mask.canvas, 0, 0, w, h);
        removed.globalCompositeOperation = 'destination-out';
        removed.drawImage(added.canvas, 0, 0, w, h);
        removed.drawImage(shade.canvas, 0, 0, w, h);
        added.globalCompositeOperation = 'destination-out';
        added.drawImage(mask.canvas, 0, 0, w, h);
        added.drawImage(shade.canvas, 0, 0, w, h);
        shade.drawImage(mask.canvas, 0, 0, w, h);
        blend(shade, palette.existing, 0.52);
        blend(added, palette.added, 0.92);
        blend(removed, palette.removed, 0.9);
      } else {
        for (const o of base ? model.old : lower ? model.alt : model.add) sweep(shade, o);
        blend(shade, palette.existing, 0.56);
      }
    }
    function paintHours() {
      const r = scale * study.spacing;
      ctx.save();
      ctx.beginPath();
      for (const p of target.polys) for (const ring of p) trace(ctx, ring);
      ctx.clip('evenodd');
      study.pts.forEach(([x, y], i) => {
        const loss = day.samples[i].lost;
        ctx.fillStyle = lossColor(loss);
        ctx.fillRect(X(x) - r / 2, Y(y) - r / 2, r + 0.4, r + 0.4);
      });
      ctx.restore();
    }
    if (cumulative && day && study && !target.z) paintHours();
    for (const a of common) poly(ctx, a.polys, a.h ? '#fffdf8' : palette.unknown, '#7e8790', 0.85);
    for (const a of model.old) poly(ctx, a.polys, base ? palette.old : '#e7e4dc', '#526782', 1.3);
    if (!base)
      for (const a of lower ? model.alt : model.add)
        if (a.h > 0) poly(ctx, a.polys, palette.proposal, '#113351', 1.25);
    if (!base) {
      ctx.setLineDash([4, 3]);
      for (const o of model.add) if (o.h === 0) poly(ctx, o.polys, null, '#833715', 2);
      ctx.setLineDash([]);
    }
    poly(ctx, target.polys, null, '#fff', 3.8);
    poly(ctx, target.polys, null, palette.edge, 2.2);
    const used = [];
    function label(t, x, y, f, color, bg, angle = 0, pad = 3) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.font = '600 ' + f + 'px Instrument,Arial';
      const width = ctx.measureText(t).width + 2 * pad;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (bg) {
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(-width / 2, -f / 2 - pad, width, f + 2 * pad, 4);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#fffdf7';
        ctx.lineWidth = 3;
        ctx.strokeText(t, 0, 0);
      }
      ctx.fillStyle = color;
      ctx.fillText(t, 0, 0);
      ctx.restore();
      return width;
    }
    if (!compact && !cumulative) {
      const [u, v] = E.center(E.bounds(target.polys));
      if (X(u) > 50 && X(u) < w - 50 && Y(v) > 65 && Y(v) < h - 38) {
        const name = short(target.name, 32);
        const size = label(name, X(u), Y(v), 12, 'white', palette.edge, 0, 6);
        used.push([X(u), Y(v), size, 24]);
      }
      const [x, y] = E.center(model.box);
      const height = Math.max(
        0,
        ...(base ? model.old : lower ? model.alt : model.add).map((a) => a.h || 0),
      );
      const txt = height ? height + ' ft' : base ? 'Existing' : 'Removed';
      if (!used.some(([u, v, s]) => Math.abs(X(x) - u) < s / 2 + 30 && Math.abs(Y(y) - v) < 28)) {
        const size = label(txt, X(x), Y(y), 13, 'white', base ? palette.old : palette.proposal, 0, 6);
        used.push([X(x), Y(y), size, 22]);
      }
    }
    const names = new Set(),
      segments = [];
    for (const a of streets)
      if (visible(a)) {
        const r = a.line;
        for (let i = 2; i < r.length; i += 2) {
          let x = X(r[i - 2]),
            y = Y(r[i - 1]),
            dx = X(r[i]) - x,
            dy = Y(r[i + 1]) - y;
          const clamp = (o, v, min, max) =>
            v
              ? [(min - o) / v, (max - o) / v].sort((a, b) => a - b)
              : o < min || o > max
                ? [1, 0]
                : [0, 1];
          const [u, v] = clamp(x, dx, 10, w - 10),
            [b, t] = clamp(y, dy, compact ? 10 : 54, h - 12);
          const start = Math.max(u, b, 0),
            end = Math.min(v, t, 1);
          if (start >= end) continue;
          const len = Math.hypot(dx, dy) * (end - start);
          if (len > 50)
            segments.push({
              name: a.name,
              len,
              x: x + (dx * (start + end)) / 2,
              y: y + (dy * (start + end)) / 2,
              angle: Math.atan2(dy, dx),
            });
        }
      }
    for (let { name, len, x, y, angle } of segments.sort((a, b) => b.len - a.len)) {
      if (names.has(name)) continue;
      const f = compact ? 12 : 13;
      ctx.font = '600 ' + f + 'px Instrument,Arial';
      const d = ctx.measureText(name).width;
      if (len < d * 0.95) continue;
      const a = Math.abs(Math.cos(angle)) * d + 12,
        b = Math.abs(Math.sin(angle)) * d + 12;
      if (
        used.some(
          ([u, v, r, t]) => Math.abs(u - x) < (a + r) / 2 + 4 && Math.abs(v - y) < (b + t) / 2 + 4,
        )
      )
        continue;
      if (Math.abs(angle) > Math.PI / 2) angle += Math.PI;
      label(name, x, y, f, '#4b5969', null, angle);
      used.push([x, y, a, b]);
      names.add(name);
    }
    if (cumulative && study && day && target.z > 0) {
      paintHours();
      poly(ctx, target.polys, null, palette.edge, 2.2);
    }
    if (sketch.length) {
      ctx.strokeStyle = '#aa4224';
      ctx.lineWidth = 2;
      ctx.beginPath();
      trace(ctx, sketch, false);
      ctx.stroke();
      for (let j = 0; j < sketch.length; j += 2) {
        ctx.fillStyle = '#da5726';
        ctx.beginPath();
        ctx.arc(X(sketch[j]), Y(sketch[j + 1]), 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (!cumulative && s.altitude <= 0) {
      ctx.fillStyle = '#1c2f4b88';
      ctx.fillRect(0, 0, w, h);
      label('Sun below horizon', w / 2, h / 2, 16, '#fff', palette.ink, 0, 10);
    }
    const unit =
      [1, 2, 5, 10, 20, 25, 50, 100, 200, 300, 500, 1000, 2000, 5000]
        .filter((a) => a * scale < Math.min(127, w / 3))
        .pop() || 1;
    const size = unit * scale;
    ctx.fillStyle = '#fffdf6ed';
    ctx.fillRect(10, h - 42, size + 24, 33);
    ctx.fillStyle = palette.ink;
    ctx.fillRect(22, h - 21, size, 3);
    ctx.fillRect(22, h - 24, 1.5, 6);
    ctx.fillRect(20.5 + size, h - 24, 1.5, 6);
    label(unit + ' ft', 22 + size / 2, h - 31, 11, palette.ink, null);
    ctx.save();
    ctx.translate(w - 34, compact ? 36 : 88);
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf8eb';
    ctx.fill();
    if (s.altitude > 0 && !cumulative) {
      ctx.beginPath();
      ctx.arc(s.x * 22, -s.y * 22, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#f6af24';
      ctx.fill();
    }
    ctx.fillStyle = palette.ink;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(7, 14);
    ctx.lineTo(0, 9);
    ctx.lineTo(-7, 14);
    ctx.fill();
    label('N', 0, -14, 11, palette.ink, null);
    ctx.restore();
    if (!compact) {
      const text =
        'Cambridge GIS  /  ' + (cumulative ? 'Daily loss' : 'Ground  ·  ' + formatTime(s.minute));
      ctx.font = '500 11px Instrument,Arial';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fffdf7eb';
      ctx.fillRect(w - ctx.measureText(text).width - 24, h - 32, ctx.measureText(text).width + 16, 22);
      ctx.fillStyle = palette.ink;
      ctx.fillText(text, w - 16, h - 17);
    }
  }
  return { fit, render };
}
const bins = ['#d4e9df', '#ffdd93', '#f6a24e', '#e16b37', '#ad422f', '#6c253b'];
function lossColor(t) {
  return bins[t === 0 ? 0 : t < 30 ? 1 : t < 60 ? 2 : t < 90 ? 3 : t < 120 ? 4 : 5];
}
function legend(mode) {
  const marks =
    mode === 'hours'
      ? ['0', '<30', '30–59', '60–89', '90–119', '120+ min'].map((t, i) => [bins[i], t])
      : mode === 'diff'
        ? [
            ['#afb5bd', 'Existing shade'],
            [palette.added, 'New shade'],
            [palette.removed, 'Sun regained'],
          ]
        : [['#afb5bd', 'Shade']];
  marks.push(
    [
      mode === 'old' ? palette.old : palette.proposal,
      mode === 'old' ? 'Current building' : mode === 'alt' ? 'Lower option' : 'Test building',
    ],
    [palette.edge, 'Study area'],
    [palette.unknown, 'Unknown height'],
  );
  return marks
    .map(([color, t]) => '<span><i style="background:' + color + '"></i>' + t + '</span>')
    .join('');
}
