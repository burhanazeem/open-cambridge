import * as T from "three";

// Seat, trim and handholds live in a separate, short-range perspective pass.
// The exterior camera can still sit beyond the opaque fleet shell. Nothing
// in this room can be seen by street traffic or reflected into the river.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const tau = Math.PI * 2;

export function seatMotion() {
  let phase = 0, lean = 0, velocity = 0, grip = 0, swing = 0;
  const rest = () => ({ eye: 0, heave: 0, roll: 0, grip: 0, twist: 0 });
  return function step(pose, dt, reduced) {
    if (reduced || pose.phase !== "moving") {
      phase = lean = velocity = grip = swing = 0;
      return rest();
    }
    // Use full-size train dynamics even when the passenger advances the
    // schedule at 30×. Bound the impulses after a suspended browser tab.
    const f = clamp(pose.fraction, 0, 1);
    const end = Math.min(f, 1 - f);
    const coast = Math.min(1, Math.sqrt(end / .085));
    const sign = pose.cabin.side * (f > .5 ? -1 : 1);
    const accel = sign * (1 - Math.min(1, end / .11));
    const bend = Math.sin(pose.cars[0].heading - pose.cars.at(-1).heading);
    const load = clamp(accel + .65 * bend * coast, -1, 1);
    for (let left = clamp(dt, 0, .10); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      phase = (phase + h * (1.3 + 2.7 * coast)) % (tau * 100);
      const rock = coast * (.022 * Math.sin(phase) + .007 * Math.sin(phase * 2.71));
      velocity += (54 * (.052 * load + rock - lean) - 9 * velocity) * h;
      lean += velocity * h;
      // A suspended loop swings further and settles later than a seated rider.
      swing += (45 * (.18 * load + 2.3 * rock - Math.sin(grip)) - 3.9 * swing) * h;
      grip += swing * h;
    }
    return { eye: lean, roll: -.115 * lean, grip: clamp(grip, -.29, .29),
      twist: .05 * coast * Math.sin(.81 * phase),
      heave: coast * (.012 * Math.sin(phase * 1.44) + .004 * Math.cos(phase * 3.1)) };
  };
}

// Warm molded panels, dark seals, brushed steel and the molded seat shells
// share one vertex-color draw. A second copy of a single swinging loop
// mesh costs one draw per pivot, independent of the number of metal ribs.
function batch(material) {
  const points = [], colors = [], indices = [], c = new T.Color();
  function face(a, b, d, e, color, shade = 1) {
    const start = points.length / 3;
    points.push(...a, ...b, ...d, ...e);
    c.setHex(color).multiplyScalar(shade);
    for (let i = 0; i < 4; i++) colors.push(c.r, c.g, c.b);
    indices.push(start, start + 1, start + 2, start + 2, start + 3, start);
  }
  function panel(x1, x2, y1, y2, z, color, shade = 1) {
    face([x1, y1, z], [x2, y1, z], [x2, y2, z], [x1, y2, z], color, shade);
  }
  // Sample the same corner angles at every depth so the curved edges join
  // without hairline gaps when turning to look along the car.
  function path(x, y, w, h, r, z) {
    const p = [];
    for (let i = 0; i < 4; i++) {
      const a = x + (i === 0 || i === 3 ? 1 : -1) * (w - r);
      const b = y + (i < 2 ? 1 : -1) * (h - r);
      for (let j = 0; j <= 8; j++) {
        const t = (i + j / 8) * Math.PI / 2;
        p.push([a + r * Math.cos(t), b + r * Math.sin(t), z]);
      }
    }
    return p;
  }
  function rim(x, y, w, h, r, start, levels) {
    let p = path(x, y, w, h, r, start);
    for (const [dw, dh, radius, z, color, shade = 0] of levels) {
      const q = path(x, y, w + dw, h + dh, radius, z);
      for (let i = 0; i < p.length; i++) {
        const j = (i + 1) % p.length;
        face(p[i], p[j], q[j], q[i], color, 1 + shade * (p[i][1] - y) / h);
      }
      p = q;
    }
  }
  function stud(x, y, z, r, color, shade = 1) {
    for (let i = 0; i < 12; i++) {
      const p = a => [x + r * Math.cos(a), y + r * Math.sin(a), z];
      face([x, y, z], p(tau * i / 12), p(tau * (i + 1) / 12), [x, y, z], color, shade);
    }
  }
  function rod(x1, y1, x2, y2, z, radius, tones) {
    const t = Math.atan2(y2 - y1, x2 - x1), s = Math.sin(t), c = Math.cos(t);
    const p = (x, y, a) => [x + radius * s * Math.sin(a), y - radius * c * Math.sin(a), z + radius * Math.cos(a)];
    for (let i = 0; i < tones.length; i++) {
      const a = (i / tones.length - .5) * Math.PI, b = a + Math.PI / tones.length;
      face(p(x1, y1, a), p(x2, y2, a), p(x2, y2, b), p(x1, y1, b), tones[i]);
    }
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    return new T.Mesh(g, material);
  }
  return { face, panel, stud, rim, rod, finish };
}

const steel = [0x394347, 0x889598, 0xd7ddda, 0xfffef1, 0xc0cbc9, 0x859294, 0x5c6a6e, 0x394347, 0x93a2a3, 0xc9d2cd, 0x3c474b];
const dark = [0x0d1419, 0x394147, 0x455258, 0x30383b, 0x242b2e, 0x14191a, 0x1c2225];

function handhold(material, red) {
  const { rod, stud, rim, panel, finish } = batch(material);
  const band = red ? 0x343c43 : 0x234d3e;
  // Webbing folded over a rail, riveted to a rounded triangular handle.
  panel(-.054, .054, -.39, 0, 0, band);
  panel(-.045, .045, -.36, -.03, .009, 0x606a6e);
  panel(-.048, .048, -.24, -.07, .014, band);
  rod(-.066, -.31, .066, -.31, .03, .033, steel);
  stud(0, -.17, .025, .021, 0xbbbeb4);
  for (const k of [-1, 1]) {
    rod(0, -.34, k * .193, -.595, 0, .035, dark);
    stud(k * .193, -.595, .003, .036, 0x2e3437);
  }
  rod(-.194, -.598, .194, -.598, .009, .04, dark);
  rim(0, -.012, .046, .046, .046, .073,
    [[.015, .015, .061, .079, 0x7f8c8f], [.022, .022, .068, .061, 0x343c41]]);
  stud(0, -.012, .074, .046, 0x21282a);
  return finish();
}

function bench(b, center, w, red, base) {
  const { rim, panel, face, stud } = b;
  const blue = red ? 0x356489 : 0x356874, inset = red ? 0x254f73 : 0x23535b;
  // Concave seat backs taper into the lower molding. Each shell has a
  // raised edge and a shallow panel of patterned upholstery.
  const y = base - .96;
  rim(center, y, w - .14, .78, .13, .23, [
    [.063, .06, .17, .29, blue, .23], [.10, .105, .20, .33, 0x95a9b2, .4],
    [.127, .134, .22, .28, 0x496373, .35], [.133, .14, .22, .2, 0x1f3640],
  ]);
  for (let j = 0; j < 16; j++) {
    const a = j / 8 - 1, d = (j + 1) / 8 - 1;
    const p = (u, v) => [center + (w - .14) * u, y + v * (.781 - .05 * u ** 8), .228 + .05 * u * u + Math.max(0, -v) * .25];
    face(p(a, -1), p(d, -1), p(d, 1), p(a, 1), inset, 1.04 - .24 * a * a);
  }
  for (let i = -5; i <= 5; i++) {
    const x = center + i * (w - .2) / 6;
    for (let j = 0; j < 4; j++) {
      const h = base - .24 - j * .11 + (i % 2 ? -.05 : 0);
      const z = .252 + .05 * ((x - center) / (w - .14)) ** 2;
      const color = (i * 5 + j + 8) % 7 === 0 ? 0xb4835d : 0x528292;
      face([x - .034, h, z], [x, h + .047, z], [x + .034, h, z], [x, h - .047, z], color, .8);
    }
  }
  stud(center, base - .104, .33, .014, 0x829da7);
  face([center - w, y - .89, .48], [center + w, y - .89, .48],
    [center + w, y - .97, 1.64], [center - w, y - .97, 1.64], blue);
  panel(center - w, center + w, y - 1.12, y - .97, 1.64, 0x243d4b);
}

// Change the seat distance with the viewport. In portrait, show a little
// more ceiling and a narrower bay, keeping both Back Bay towers in view.
export function seatView(aspect) {
  const portrait = clamp((1.24 - aspect) / .75, 0, 1);
  const height = 2.64 + portrait * .72;
  const width = height * aspect;
  const half = width * (.705 + .207 * portrait);
  const top = height * (.645 + .033 * portrait), bottom = height * (-.571 + .048 * portrait);
  return { height, width, half, portrait, top, bottom, distance: height / Math.tan(Math.PI * 30 / 180) };
}

function bay(material, v, red) {
  const b = batch(material);
  const { panel, rim, rod, stud, face, finish } = b;
  const { width, half: w, top, bottom, height, distance } = v;
  const body = red ? 0xc7c9c3 : 0xd9d1b9, stripe = red ? 0xb22c2b : 0x13724f;
  const h = (top - bottom) / 2, y = bottom + h, corner = .39;
  const outer = w + .28;
  // Aperture, rubber compression strip, bright aluminum and chamfered trim.
  rim(0, y, w, h, corner, -.16, [
    [0, 0, corner, -.045, 0x323c40, -.38], [.021, .021, corner + .021, -.022, 0x697477],
    [.04, .04, corner + .04, -.01, 0x151d21], [.074, .074, corner + .074, .004, 0x21272a, .18],
    [.087, .087, corner + .087, -.01, 0x0b1417], [.096, .096, corner + .096, .007, 0x919b9a],
    [.112, .112, corner + .112, .026, 0xe3e5db, .16], [.132, .132, corner + .132, .027, 0x727d7d],
    [.179, .179, corner + .14, .095, 0x9ba29e, -.43], [.205, .205, corner + .15, .122, 0xe1e2d9, .17],
    [.222, .222, corner + .156, .127, 0x929994, .17], [.228, .228, corner + .156, .126, 0x525957],
    [.28, .28, 0, .125, body, -.08],
  ]);
  for (const side of [-1, 1]) {
    panel(side * outer, side * 30, -15, 15, .125, body);
    const seam = side * (outer + .44);
    panel(seam - .02, seam + .02, -10, 12, .146, 0x6d7472);
    panel(seam, seam + .016, -10, 12, .15, 0xf4f4ec);
    for (const y of [bottom + .28, top - .35]) {
      stud(side * (w + .203), y, .145, .027, 0x686d6c);
      stud(side * (w + .203), y + .006, .148, .015, 0xc3cccb);
    }
    // At an angle the rider can see the stainless pocket of the next door.
    const far = outer + 1.39;
    for (let i = 0; i < 2; i++) {
      const x = side * (far + i * 2.15);
      panel(x - 1.052, x + 1.052, -9, top + .37, .18, 0x818b8d);
      panel(x - 1.02, x + 1.02, -9, top + .35, .19, 0xabb4b3);
      panel(x - .718, x + .718, -.72, top - .16, .204, 0x33464e);
      rim(x, (top - .88) / 2, .67, (top + .56) / 2, .18, .22,
        [[.058, .06, .238, .24, 0x232e32], [.085, .085, .24, .232, 0x697778], [.11, .11, .26, .212, 0xdbdfd6]]);
      panel(x - 1.015, x + 1.015, -1.63, -1.48, .218, stripe);
    }
  }
  panel(-outer, outer, top + .28, 19, .125, body);
  panel(-outer, outer, -14, bottom - .28, .125, 0x98a19d);
  // Sill with a projecting return and a dark seam below it.
  const shelf = bottom - .24;
  face([-outer, shelf, .13], [outer, shelf, .13], [outer, shelf - .035, .354], [-outer, shelf - .035, .354], 0xe0e1d9);
  panel(-outer, outer, shelf - .11, shelf - .035, .354, 0x9aa4a5);
  panel(-outer, outer, shelf - .125, shelf - .11, .35, 0x414e56);
  panel(-outer, outer, shelf - .22, shelf - .125, .14, 0x565e60);
  const seats = clamp(Math.round(outer / .77), 2, 7), seat = outer / seats;
  for (let i = 0; i < seats; i++) bench(b, -outer + (i * 2 + 1) * seat, seat, red, shelf - .046);
  // Overhead grille and illuminated coving extend over the door pockets.
  const fascia = top + .287, edge = height * .887;
  panel(-30, 30, fascia, fascia + .04, .16, 0x465056);
  panel(-30, 30, fascia + .04, fascia + .08, .165, stripe);
  for (let i = 0; i < 5; i++) {
    const a = fascia + .113 + .041 * i;
    panel(-30, 30, a, a + .02, .16, 0x737b77);
    panel(-30, 30, a + .02, a + .03, .16, 0xe6e4d9);
  }
  for (const [a, z, color] of [[0, .22, 0x535f62], [.047, .24, 0xb6c4be], [.082, .28, 0xf3f4e4],
    [.213, .28, 0xa7b5b1], [.246, .29, 0x54646b], [.31, .2, 0x919b9a]]) {
    panel(-30, 30, edge + a, edge + a + .16, z, color);
  }
  for (let j = -4; j <= 4; j++) panel(j * 3.3 - 1.65, j * 3.3 - 1.62, edge, edge + .29, .34, 0x56615f);

  const railZ = distance * .225;
  const barY = height * .713;
  rod(-30, barY, 30, barY, railZ, .061, steel);
  for (const side of [-1, 1]) {
    const x = side * Math.min(outer + .18, width * (.699 + v.portrait * .118));
    rod(x, shelf - 1.12, x, barY, railZ, .069, steel);
    for (const a of [barY, shelf - .02, shelf - .24]) {
      rod(x, a - .079, x, a + .079, railZ, .087, steel);
      stud(x, a, railZ + .092, .029, 0x555d60);
      stud(x, a + .005, railZ + .096, .017, 0xb8c2bf);
    }
    rod(x, shelf - 1.09, x + side * .45, shelf - 1.35, railZ, .063, steel);
  }
  const mesh = finish();
  mesh.name = "Bench, handrails, doors and window reveal";
  return mesh;
}

// A short electronic sign updates at station boundaries, never per frame.
// Its information comes from the same scheduled call as the accessible HUD.
function destination(red) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 128;
  const ink = canvas.getContext("2d");
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const banner = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texture, toneMapped: false }));
  banner.name = "Car destination display";
  let last;
  function update(ride) {
    const { pose, subway: { run, end } } = ride;
    const next = pose.phase === "moving" && pose.index < end;
    const name = run.calls[pose.index + (next ? 1 : 0)].name;
    const label = (next ? "Next   " : "At   ") + name;
    if (label === last) return;
    last = label;
    ink.fillStyle = "#293237"; ink.fillRect(0, 0, 1024, 128);
    ink.fillStyle = "#10181c"; ink.fillRect(7, 7, 1010, 111);
    ink.fillStyle = "#67747b"; ink.fillRect(0, 120, 1024, 8);
    ink.fillStyle = red ? "#be302d" : "#008359"; ink.fillRect(10, 9, 114, 106);
    ink.fillStyle = "#fff"; ink.beginPath(); ink.arc(67, 62, 41, 0, tau); ink.fill();
    ink.fillStyle = "#0b1114"; ink.fillRect(40, 35, 54, 13); ink.fillRect(60, 43, 14, 47);
    ink.fillStyle = "#ffce7a"; ink.font = "bold 64px system-ui,sans-serif";
    ink.textBaseline = "middle"; ink.fillText(label, 156, 59, 832);
    texture.needsUpdate = true;
  }
  return { banner, update, dispose() { banner.geometry.dispose(); banner.material.dispose(); texture.dispose(); } };
}

export function cabinView(red) {
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(60, 1, .045, 50);
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false });
  const loop = handhold(material, red), loops = [loop, loop.clone()];
  const { banner, update, dispose: releaseSign } = destination(red);
  scene.add(...loops, banner);
  let wall, current, view;
  function resize(aspect) {
    if (current === aspect) return;
    current = eye.aspect = aspect;
    eye.updateProjectionMatrix();
    if (wall) { scene.remove(wall); wall.geometry.dispose(); }
    view = seatView(aspect);
    wall = bay(material, view, red);
    scene.add(wall);
    const { width, height, distance, portrait } = view;
    const signWidth = Math.min(2.64, width * 1.02);
    banner.scale.set(signWidth, signWidth / 8, 1);
    banner.position.set(0, height * .788, .277);
    loops.forEach((l, i) => {
      l.name = "Hanging grip " + i;
      l.scale.setScalar(1.17 - .23 * portrait);
      l.position.set(width * (i ? .49 : -.501), height * .713, distance * .225 + .061);
    });
  }
  function draw(renderer, ride, aspect, m) {
    resize(aspect);
    update(ride);
    const { pose, orbit, elevation } = ride;
    const dim = pose.underground ? .62 : .88;
    material.color.setRGB(dim, dim, dim);
    eye.position.set(m.eye, m.heave, view.distance);
    eye.rotation.set(clamp(elevation, -.45, .45) * .71, -.78 * clamp(orbit, -.72, .72), m.roll, "YXZ");
    loops[0].rotation.z = m.grip;
    loops[1].rotation.z = .91 * m.grip + m.twist;
    const auto = renderer.autoClear;
    try {
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, eye);
    } finally {
      renderer.autoClear = auto;
    }
  }
  function dispose() {
    wall?.geometry.dispose();
    loop.geometry.dispose();
    material.dispose();
    releaseSign();
  }
  return { draw, dispose };
}
