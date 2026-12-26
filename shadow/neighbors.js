/* Ground-only parcel comparison for the print appendix and CSV. The 600 ft
   margin limits observation points only. Any mapped building may cast shade. */
function neighborScreen(E, data, parcels, cfg) {
  'use strict';
  if (!cfg.changes.length) return [];
  const { old, add, context, box, loc } = E.model(data, cfg);
  const screen = { l: box.l - 600, b: box.b - 600, r: box.r + 600, t: box.t + 600 };
  const step = 10;
  const first = (a) => Math.ceil(a / step - 0.5) * step + step / 2;
  const contains = (q, x, y) => x >= q.l && x <= q.r && y >= q.b && y <= q.t;
  const tree = (items) => E.tree(items.filter((o) => o.h > 0));
  const before = tree(old),
    after = tree(add),
    shared = tree(context);
  const tallest = Math.max(before?.h || 0, after?.h || 0);
  if (!tallest) return [];
  // Even a footprint with no usable height disqualifies a ground sample.
  const footprints = data.all
    .concat(add.filter((o) => o.h > 0))
    .filter((o) => E.intersects(o, screen));
  const slots = E.dates.flatMap((date) =>
    [540, 720, 900, 1080].map((minute) => {
      const sun = E.sun(loc, date, minute);
      if (sun.altitude <= 0) return null;
      // A conservative bound for the union of both sets of changed shadows.
      const dx = sun.dx * tallest,
        dy = sun.dy * tallest;
      return {
        sun,
        l: box.l + Math.min(0, dx),
        b: box.b + Math.min(0, dy),
        r: box.r + Math.max(0, dx),
        t: box.t + Math.max(0, dy),
      };
    }),
  );
  const rows = [];
  for (const { id, gid, addr, polys } of parcels) {
    const q = E.bounds(polys);
    if (!E.intersects(q, screen)) continue;
    const candidates = [];
    slots.forEach((slot, i) => {
      if (slot && E.intersects(q, slot)) candidates.push(i);
    });
    if (!candidates.length) continue;
    const solids = footprints.filter((o) => E.intersects(q, o));
    const snaps = slots.map((slot) => slot && [0, 0]);
    let n = 0;
    const right = Math.min(screen.r, q.r),
      top = Math.min(screen.t, q.t);
    for (let x = first(Math.max(screen.l, q.l)); x <= right; x += step) {
      for (let y = first(Math.max(screen.b, q.b)); y <= top; y += step) {
        if (!E.inside(x, y, polys)) continue;
        if (solids.some((o) => contains(o, x, y) && E.inside(x, y, o.polys))) continue;
        n++;
        for (const i of candidates) {
          const slot = slots[i];
          if (!contains(slot, x, y)) continue;
          const a = E.hit(before, x, y, 0, slot.sun),
            b = E.hit(after, x, y, 0, slot.sun);
          if (a === b || E.hit(shared, x, y, 0, slot.sun)) continue;
          snaps[i][b ? 0 : 1] += step * step;
        }
      }
    }
    const peak = (k) => Math.max(0, ...snaps.map((s) => (s ? s[k] : 0)));
    const maxAdd = peak(0),
      maxRemove = peak(1);
    if (!maxAdd && !maxRemove) continue;
    const peakIndex = snaps.findIndex((s) => s && (maxAdd ? s[0] === maxAdd : s[1] === maxRemove));
    rows.push({ id, gid, addr, n, snaps, maxAdd, maxRemove, peakIndex });
  }
  return rows.sort((a, b) => b.maxAdd - a.maxAdd || b.maxRemove - a.maxRemove);
}
if (typeof module !== 'undefined') module.exports = neighborScreen;
