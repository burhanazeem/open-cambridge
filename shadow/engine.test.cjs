// Run with node --test shadow/engine.test.cjs. No network or GIS files needed.
const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('./engine.js');
const reference = require('./solar-reference.json');

const close = (actual, expected, tolerance, label) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: expected ${expected} ± ${tolerance}, got ${actual}`,
  );
const rect = (l, b, r, t) => [l, b, r, b, r, t, l, t];
const solid = (h, ...rings) => engine.prep({ h, polys: [rings] });
const ray = (x, y, slope = 1) => ({ x, y, slope });
const loc = engine.location(reference.x, reference.y);

test('inverse Massachusetts Mainland projection, meridian convergence and scale match PROJ', () => {
  for (const key of ['lat', 'lon', 'convergence', 'scale']) {
    close(loc[key], reference[key], 1e-8, key);
  }
});

test('24 Eastern civil times agree with PyEphem without refraction, including EST and EDT', () => {
  assert.deepEqual(engine.dates, ['2026-03-20', '2026-06-21', '2026-09-22', '2026-12-21']);
  const expected = new Set(
    engine.dates.flatMap((d) =>
      ['07:30', '09:00', '12:00', '15:00', '16:30', '18:00'].map((t) => d + 'T' + t),
    ),
  );
  for (const c of reference.cases) {
    assert.ok(expected.delete(c.date + 'T' + c.time), c.local);
    assert.equal(Date.parse(c.local), Date.parse(c.utc));
    const [hour, minute] = c.time.split(':').map(Number);
    const s = engine.sun(loc, c.date, hour * 60 + minute);
    for (const key of ['altitude', 'azimuth', 'gridAzimuth']) {
      close(s[key], c[key], 0.01, c.local + ' ' + key);
    }
    if (c.altitude < 0) {
      assert.deepEqual([s.dx, s.dy], [0, 0]);
    } else {
      const length = reference.scale / Math.tan((c.altitude * Math.PI) / 180);
      const a = (c.gridAzimuth * Math.PI) / 180;
      // A 1 ft pole casts a shadow in the direction opposite the sun.
      close(s.dx, -length * Math.sin(a), 0.003 * length, c.local + ' east');
      close(s.dy, -length * Math.cos(a), 0.003 * length, c.local + ' north');
    }
  }
  assert.equal(expected.size, 0);
  assert.throws(() => engine.sun(loc, '2026-03-21', 720), /date/i);
});

test('cardinal rays stop at roof height and ignore walls behind the observer', () => {
  for (const [dx, dy] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ]) {
    const x = dx * 11,
      y = dy * 11;
    const wall = solid(12, rect(x - 1, y - 1, x + 1, y + 1));
    const toward = ray(dx, dy);
    assert.equal(engine.hit(wall, 0, 0, 2, toward), true); // tangent at the leading roof edge
    assert.equal(engine.hit(wall, 0, 0, 2.01, toward), false);
    assert.equal(engine.hit(wall, 0, 0, 0, ray(-dx, -dy)), false);
    assert.equal(engine.hit(wall, 2 * dy, 2 * dx, 0, toward), false);
    assert.equal(engine.hit(wall, 0, 0, 12, toward), false);
  }
});

test('oblique ray meets a wall 3 ft east and 4 ft north at exactly 5 ft range', () => {
  const s = ray(0.6, 0.8, 2);
  const wall = solid(15, rect(2, 4, 6, 8));
  assert.equal(engine.hit(wall, 0, 0, 4.99, s), true);
  assert.equal(engine.hit(wall, 0, 0, 5.01, s), false);
  // The box overlaps the ray, but this triangular building does not.
  assert.equal(engine.hit(solid(100, [1, 6, 4, 6, 1, 10]), 0, 0, 0, s), false);
});

test('sunlight in a courtyard depends on the inner wall, not the outer footprint', () => {
  const court = solid(10, rect(-20, -20, 20, 20), rect(-4, -4, 4, 4));
  assert.equal(engine.inside(0, 0, court.polys), false);
  assert.equal(engine.hit(court, 0, 0, 0, ray(0, 1, 2)), true);
  assert.equal(engine.hit(court, 0, 0, 0, ray(0, 1, 3)), false);
});

test('a short near building does not occlude a tall distant blocker at a low sun angle', () => {
  const near = solid(0.5, rect(-5, 100, 5, 120));
  const far = solid(61, rect(-5, 6000, 5, 6020));
  const offAxis = solid(1000, rect(10, 3500, 30, 3600));
  const s = ray(0, 1, 0.01);
  assert.equal(engine.hit(engine.tree([]), 0, 0, 0, s), false);
  assert.equal(engine.hit(engine.tree([near, offAxis]), 0, 0, 0, s), false);
  const scene = engine.tree([far, offAxis, near]);
  assert.equal(engine.hit(scene, 0, 0, 0, s), true);
  assert.equal(engine.hit(scene, 0, 0, 2, s), false);
});

// A synthetic site aligned to 5 ft sampling cells in Cambridge State Plane.
const site = (l, b, r, t) => rect(765790 + l, 2958980 + b, 765790 + r, 2958980 + t);
const winter = '2026-12-21';
const wall = site(-30, -20, 30, -10);
const building = (row, h, ring) => ({ row, h, polys: [[ring]] });
function scene(buildings, changes, cap = 100, ring = site(-5, 0, 5, 5), z = 0) {
  return engine.prepare(engine.dataset({ buildings }), { changes, cap, target: { polys: [[ring]], z } });
}

test('demolition reverses new shade, and below-horizon hours are absent', () => {
  const demolition = scene([building(1, 20, wall)], [{ row: 1, h: 0 }]);
  const construction = scene([], [{ ring: wall, h: 20 }]);
  assert.equal(demolition.pts.length, 2);
  assert.deepEqual(engine.instant(demolition, winter, 720), [2, 0, 0, 0, 2]);
  assert.deepEqual(engine.instant(construction, winter, 720), [0, 2, 2, 2, 0]);
  assert.equal(engine.instant(demolition, winter, 1080), null);
  const remove = engine.daily(demolition, winter),
    add = engine.daily(construction, winter);
  assert.ok(remove.gain > 0);
  assert.equal(remove.lost, 0);
  assert.equal(remove.gain, add.lost);
  assert.equal(add.gain, 0);
  assert.equal(add.mean[0] - add.mean[1], add.lost);
  assert.equal(add.affected, 2);
  assert.equal(add.peak, 2);
  assert.equal(add.snaps[3], null);
  assert.equal(add.mean[0], add.daylight);
  assert.equal(add.daylight, add.series.length * add.step);
});

test('unchanged roof and a fully shaded control produce no incremental loss', () => {
  const same = scene([building(1, 20, wall)], [{ row: 1, h: 20 }]);
  const masked = scene([building(2, 30, wall)], [{ ring: site(-5, -18, 5, -12), h: 15 }]);
  for (const study of [same, masked]) {
    assert.deepEqual(engine.instant(study, winter, 720), [2, 2, 2, 0, 0]);
    const day = engine.daily(study, winter);
    assert.deepEqual(day.mean, [day.mean[0], day.mean[0], day.mean[0]]);
    assert.deepEqual([day.lost, day.gain, day.affected, day.peak], [0, 0, 0, 0]);
  }
});

test('continuous sun differs from total hours, and simultaneous losses and gains stay separate', () => {
  // Hand-scheduled shade isolates the daily integrator from geometry. The two
  // points have a ten-hour exposure window, well within the June daylight span.
  const study = {
    m: { loc },
    pts: [
      [0, 0],
      [1, 0],
    ],
    shade({ minute }, [x]) {
      const hour = minute / 60;
      if (hour < 8 || hour >= 18) return 7;
      if (x === 1) return hour < 13 ? 1 : 0; // removal restores five hours
      return (hour >= 10 && hour < 11) || (hour >= 14 && hour < 15) ? 2 : 0;
    },
  };
  for (const step of [1, 5, 10]) {
    const day = engine.daily(study, '2026-06-21', step);
    assert.deepEqual(day.samples[0].sun, [600, 480, 600]);
    assert.deepEqual(day.samples[0].best, [600, 180, 600]);
    assert.deepEqual(day.samples[1].best, [300, 600, 600]);
    assert.deepEqual(day.mean, [450, 540, 600]);
    assert.deepEqual(day.five, [1, 0.5, 1]);
    assert.deepEqual([day.lost, day.gain, day.affected, day.worst], [60, 150, 1, 120]);
    assert.deepEqual(engine.instant(study, '2026-06-21', 630), [1, 1, 0, 1, 1]);
  }
});

test('a narrow upper step extends shade beyond a podium, with a separate capped scenario', () => {
  const changes = [
    { h: 10, ring: site(-20, -30, 20, -10) },
    { h: 35, ring: site(-5, -26, 5, -20) },
  ];
  const study = scene([], changes, 18, site(-10, 0, 10, 5));
  // At a 45° solar altitude the podium cannot reach the sample row 12.5 ft away.
  assert.deepEqual(
    study.pts.map((p) => study.shade(ray(0, -1), p)),
    [0, 2, 2, 0],
  );
  // At a lower angle, the podium alone shades all four points in both options.
  assert.deepEqual(
    study.pts.map((p) => study.shade(ray(0, -1, 0.5), p)),
    [6, 6, 6, 6],
  );
});

test('roof receivers at their own height are exposed, ground inside buildings is excluded', () => {
  const roof = site(-5, 0, 5, 5);
  const buildings = [building(1, 20, roof)];
  const changes = [{ ring: wall, h: 30 }];
  assert.throws(() => scene(buildings, changes), /no sample points/i);
  const study = scene(buildings, changes, 25, roof, 20);
  assert.equal(study.pts.length, 2);
  assert.deepEqual(engine.instant(study, winter, 720), [0, 2, 0, 2, 0]);
});

test('area and point containment account for holes, concavity, winding and multiple parts', () => {
  const lShape = [0, 0, 6, 0, 6, 2, 2, 2, 2, 6, 0, 6];
  const polys = [[lShape, rect(0.5, 0.5, 1.5, 1.5)], [[8, 0, 8, 3, 10, 3, 10, 0]]];
  assert.equal(engine.area(polys), 20 - 1 + 6);
  assert.equal(engine.inside(1, 1, polys), false);
  assert.equal(engine.inside(1, 5, polys), true);
  assert.equal(engine.inside(4, 4, polys), false);
  assert.equal(engine.inside(9, 1, polys), true);
  assert.equal(engine.inside(12, 1, polys), false);
  // Shared grid boundaries are counted by exactly one of two adjacent rectangles.
  const parts = [rect(0, 0, 2, 2), rect(2, 0, 4, 2)];
  assert.equal(parts.filter((r) => engine.inside(2, 1, [[r]])).length, 1);
  assert.equal(engine.area([[site(0, 0, 0.25, 4)]]), 1);
});

test('digitized rings reject invalid shapes and allow concave and collinear outlines', () => {
  for (const ring of [
    rect(0, 0, 1, 1),
    site(-50, -20, 50, 20),
    [0, 0, 4, 0, 0, 4],
    [0, 0, 5, 0, 10, 0, 10, 4, 0, 4],
    [0, 0, 6, 0, 6, 2, 2, 2, 2, 6, 0, 6],
  ])
    assert.equal(engine.valid(ring), true, String(ring));
  for (const ring of [
    null,
    [],
    [0, 0, 4, 5],
    [1, 2, 3, 4, 5, 6, 7],
    [0, 0, NaN, 4, 9, 1],
    [0, 0, Infinity, 4, 9, 1],
    rect(0, 0, 0.5, 1),
    rect(0, 0, 6001, 5),
    [0, 0, 10, 0, 10, 0.001, 10, 5, 0, 5], // edge too short
    [0, 0, 10, 8, 0, 8, 5, 0], // crossing despite nonzero signed area
    [0, 0, 10, 0, 7, 0, 7, 4, 0, 4], // retracing an edge
    [0, 0, 8, 0, 8, 8, 4, 0, 0, 8], // non-adjacent touching
  ])
    assert.equal(engine.valid(ring), false, String(ring));
});
