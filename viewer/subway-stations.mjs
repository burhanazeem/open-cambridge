// Illustrated platforms follow the active service alignment. The file
// records and limits of the visual references are in layers/SUBWAY.md.
// Dimensions here are drawing choices in Walk's local feet.
import * as T from "three";

const palette = (tile, paving, post, fascia, spacing, ceiling, width, back = width) =>
  ({ tile, paving, post, fascia, spacing, ceiling, width, back });
export const stations = {
  "place-alfcl": palette(0x73675c, 0x938371, 0xb7bdb9, 0xad9e93, 30, 19, 30, 43),
  "place-davis": palette(0x897364, 0xa3705c, 0x346b6a, 0x9a7259, 29, 29, 30, 43),
  "place-portr": palette(0xd2c6ab, 0x92806e, 0xaba9a3, 0xe0d7bf, 28, 24, 24),
  "place-harsq": palette(0xe6d4b1, 0x716a62, 0xa32c24, 0xb0a28e, 26, 16, 20, 32),
  "place-cntsq": palette(0xe6dcc3, 0x8b7f73, 0x862a24, 0xece0ce, 24, 16, 24),
  "place-knncl": palette(0xede6dc, 0xbca991, 0x968777, 0x75675c, 27, 16, 24),
  "place-chmnl": palette(0x9cbbad, 0xaca497, 0x4e5a5a, 0x829d8d, 28, 16, 17),
  "place-unsqu": palette(0x89a79f, 0xb2aba0, 0xabaaa4, 0xe0d3b9, 24, 14, 23),
  "place-esomr": palette(0xaac7cf, 0xa5a39b, 0x737779, 0xbab9b1, 24, 15, 22),
  "place-lech": palette(0xa2b3ac, 0xaaa599, 0xb6b2a9, 0xe1dfd7, 22, 15, 24),
  "place-spmnl": palette(0xb6c9c6, 0xa8a396, 0x275344, 0x626359, 23, 15, 19),
};

function lettering(name, red, service, width, height) {
  const canvas = document.createElement("canvas");
  const rows = name === "Science Park/West End" ? ["Science Park", "West End"] :
    name === "East Somerville" ? ["East", "Somerville"] : [name];
  canvas.height = rows.length === 2 ? 212 : 128;
  canvas.width = Math.round(canvas.height * width / height);
  const c = canvas.getContext("2d");
  c.fillStyle = service ? "#191d1f" : red ? "#bd2823" : "#06744a";
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = service ? "#fbb650" : "white";
  c.font = service ? "bold 74px monospace" : "bold 78px Arial, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const [i, row] of rows.entries())
    c.fillText(row, canvas.width / 2, canvas.height * (i + .5) / rows.length, canvas.width - 50);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}

// Draw one side at a time. Longitudinal stations follow the curved rails.
// Positive lateral offsets always point toward this platform.
export function station(platform, track, side, group, body, roof) {
  const { d, station: id, name, below } = platform;
  const { tile, paving, post, fascia, spacing, ceiling, width: wall, back } = stations[id];
  const { red, half, world, cabin } = track;
  const h = red ? 3 : 1.42, edge = red ? 5.65 : 4.93, paint = red ? 0xcd332b : 0x087651;
  const alewife = id === "place-alfcl", davis = id === "place-davis", porter = id === "place-portr";
  const harvard = id === "place-harsq", central = id === "place-cntsq", kendall = id === "place-knncl";
  const charles = id === "place-chmnl", science = id === "place-spmnl", glx = !red && !science;
  const island = alewife || davis || glx, stacked = harvard || porter;
  const at = (a, x, z) => world(a, side * x, z);
  const box = (a, b, x, u, y, v, color) => body.box(a, b, side * x, side * u, y, v, color);
  const strip = (a, b, x, y, u, v, color, shade) => body.strip(a, b, side * x, y, side * u, v, color, shade);
  const cover = (a, b, x, y, u, v, color, shade) => roof.strip(a, b, side * x, y, side * u, v, color, shade);
  // Set the physical size from the gap to the train. This keeps the
  // nearer stop names legible in portrait without a screen-space label.
  const lechmere = id === "place-lech" && track.viaduct;
  const panelX = lechmere ? 9.9 : (island ? wall - 3 : wall) - .78;
  const width = Math.min(7 + name.length * .44, .47 * (panelX - cabin.offset));
  const height = name.length > 14 ? 2.34 : Math.min(1.9, width * .22);
  const names = lettering(name, red, false, width, height), nameBoard = new T.PlaneGeometry(width, height);
  if (lechmere) {
    // The city already draws the island, canopy and stairs. A smaller
    // repeater on the outer parapet faces the passenger at the stop.
    const a = d + cabin.ahead;
    sign(a, panelX, cabin.eye);
    for (const t of [a - width * .38, a + width * .38])
      box(t, t + .11, panelX + .09, panelX + .22, -.28, cabin.eye + height * .47, post);
    body.finish();
    return;
  }
  const route = red ? "RED" : track.route.slice(-1);
  const header = lettering(route + "  " + track.headsign.toUpperCase(), red, true, 10.6, 1.55);
  const headBoard = new T.PlaneGeometry(10.6, 1.55);
  function sign(a, x, z, service = false) {
    const panel = new T.Mesh(service ? headBoard : nameBoard, service ? header : names);
    panel.name = service ? "Destination" : name;
    panel.position.set(...at(a, x, z));
    panel.lookAt(...at(a, 0, z));
    group.add(panel);
  }
  function rail(a, b, x, z, tone, step = 4) {
    for (let u = a; u < b; u += step) strip(u, Math.min(u + .16, b), x, z, x, z + 3.8, tone);
    for (const height of [.6, 1.6, 2.6, 3.7])
      strip(a, b, x - .05, z + height, x - .05, z + height + .13, tone);
  }
  function seat(a) {
    const x = red ? wall - 7 : 16, frame = red ? 0x715041 : 0x252e33;
    for (const t of [a - 3, a + 2.7]) box(t, t + .31, x, x + 1.65, h, h + 1.47, 0x383f44);
    for (let i = 0; i < 4; i++) box(a - 4, a + 4, x + i * .45, x + i * .45 + .38, h + 1.47, h + 1.62, frame);
    for (let i = 0; i < 3; i++) box(a - 4, a + 4, x + 1.7, x + 1.92, h + 1.75 + i * .44, h + 2.1 + i * .44, frame);
  }
  function floor(a, b) {
    box(a, b, edge, wall, h - 3.16, h, paving);
    strip(a, b, edge + .12, h + .02, edge + 1.65, h + .02, 0xf6c448);
    strip(a, b, edge - .02, h - .42, edge - .02, h, 0xeeeace);
    const interval = porter || alewife ? 1.35 : red && !charles ? 2.15 : 5.5;
    for (let t = a; t < b - .06; t += interval) {
      strip(t, t + .055, edge + 1.67, h + .026, wall, h + .026, 0x6e645b, .72);
      strip(t, t + .065, edge + .15, h + .03, edge + 1.6, h + .03, 0xbf9133);
      if ((porter || alewife) && t + interval < b) {
        for (let i = 0; i < 3; i++) {
          const n = Math.abs(Math.floor(t * 13 + i * 7)) % 4;
          const x = edge + 1.8 + interval * (i * 3 + n);
          strip(t + .06, t + interval - .06, x, h + .021, x + interval - .06, h + .021, paving, [.76, .54, 1.14, .91][n]);
        }
      }
    }
    if (below) for (let x = edge + 1.7; x < wall; x += interval)
      strip(a, b, x, h + .029, x + .043, h + .029, 0x6b5e54);
    if (!island) return;
    strip(a, b, wall - 1.64, h + .036, wall - .1, h + .036, 0xefbc48);
    // An empty second track across the island. No invented service.
    strip(a, b, wall, -.38, wall + 12.7, -.38, 0x424649);
    for (const x of [wall + 3.8, wall + 8.5]) {
      strip(a, b, x, -.37, x, .02, 0x544738);
      strip(a, b, x - .14, .02, x + .14, .02, 0x9e9c8f);
    }
    for (let u = a; u < b - .56; u += 2.4)
      strip(u, u + .56, wall + 2, -.31, wall + 10.1, -.31, 0x5a554e);
  }
  // Elliptical ribbed bore at Porter and a shallow plaster crown at Central.
  function vault(a, b) {
    const mid = porter ? 8.2 : 14, radius = porter ? 16.3 : 10;
    const spring = porter ? 7.4 : 12.7, count = porter ? 25 : 12;
    const point = angle => [mid + radius * Math.cos(angle), spring + (ceiling - spring) * Math.sin(angle)];
    for (let i = 0; i < count; i++) {
      const angle = i * Math.PI / count, next = (i + .99) * Math.PI / count;
      const draw = i < count / 3 ? strip : cover;
      const [x, y] = point(angle), [u, v] = point(next);
      draw(a, b, x, y, u, v, tile, .8 + .15 * Math.sin(angle) - .065 * (i % 2));
      draw(a, Math.min(a + .32, b), x, y - .04, u, v - .04, 0x8d8d82);
    }
    if (central) for (const x of [14, 14.6, 15.2, 15.8])
      box(a, b, x, x + .18, 14.81, 15.02, 0x444542);
    if (porter) for (const x of [10, 11.1])
      box(a, b, x, x + .47, 22.75, 23.04, 0xfffced);
  }
  function interior(a, b, center, k) {
    const wallTop = porter ? 7.4 : central ? 12.7 : ceiling;
    const x = island || harvard ? back : wall;
    linear(a, b, x, h - .2, wallTop, tile);
    linear(a, b, x - .05, h, h + .67, 0x393837);
    if (porter || central) vault(a, b);
    else cover(a, b, -8, ceiling, x, ceiling, fascia, .76);
    if (alewife || davis) {
      const peak = alewife ? 15.1 : 18.9;
      // Twin suspended red trusses at Alewife. Davis opens into a high
      // concourse with teal trim and wall-mounted lamps.
      if (alewife) {
        for (const t of [9.7, 26]) {
          box(a, b, t, t + .42, peak, peak + .43, 0xb63630);
          box(a, b, t, t + .42, peak + 2.33, peak + 2.76, 0x722423);
          for (let p = a; p + 3.2 < b; p += 3.2) {
            body.quad(at(p, t, peak + .1), at(p + .44, t, peak + .1),
              at(p + 3.16, t, peak + 2.58), at(p + 2.72, t, peak + 2.58), 0xa82924);
          }
        }
        box(center - .09, center + .09, 18, 18.17, 14.2, ceiling, 0x434948);
        box(center - .69, center + .69, 17.34, 18.81, 13.4, 14.2, 0xfff2c8);
        if (!(k % 3)) box(center - 2, center + 2, 19, 21, h, h + 7.1, post);
      } else {
        box(a, b, 37, 43, peak - .87, peak, 0x82644b);
        rail(a, b, 37, peak, post, 4);
        box(center - .84, center + .84, 42, 43, h + 7.2, h + 8.15, 0xfff8d6);
        box(center - .57, center + .57, 8, 43, ceiling - 1.2, ceiling, fascia);
      }
      return;
    }
    if (harvard) {
      const top = platform.id === "70068" ? h : h + 14.6;
      // The path data puts Alewife-bound passengers on the upper level.
      // Split the two walks and keep the gap between them visible.
      box(a, b, wall + .3, back, top - 1.25, top, 0x604441);
      linear(a, b, back, top - 14.6, top + 11, tile);
      linear(a, b, wall + .17, top, top + 3.37, 0x8d2921);
      strip(a, b, wall + .09, top + 3.39, wall + 1.45, top + 3.39, 0x76221d);
      for (let t = a; t + 2 < b; t += 4.8) {
        box(t, t + .67, 5.8, wall, ceiling - .8, ceiling, fascia);
        strip(t + .73, t + 2.4, 9.25, ceiling - .35, 12.5, ceiling - .35, 0xfffcdf);
      }
    }
    if (porter) {
      rail(a, b, wall - 1.7, h, 0xbfc1ba);
      return;
    }
    for (let t = a; t < b - .07; t += 1.2)
      linear(t, t + .038, x - .08, h + .68, h + 5.6, 0x9b9283);
    for (let t = h + 1.7; t <= h + 5.4; t += 1)
      linear(a, b, x - .072, t, t + .036, 0xb3a99a);
    linear(a, b, x - .09, h + 5.48, h + 7.44, paint);
    linear(a, b, x - .1, h + .67, h + 1, post);
    if (kendall) {
      for (let t = a; t < b - .67; t += 6)
        box(t, t + .66, 3.3, x, ceiling - 1.45, ceiling, 0x60574e);
      for (const u of [8.6, 13, 17]) box(a, b, u, u + .36, ceiling - 1.84, ceiling - 1.49, 0x484342);
    }
    if (!harvard) {
      box(center - .77, center + .77, 19.8, wall, h, wallTop, post);
      box(center - .87, center + .87, 19.65, wall, h, h + .85, 0x504941);
    }
  }
  function linear(a, b, x, y, z, color) { strip(a, b, x, y, x, z, color); }
  function openPlatform(a, b, center, k) {
    // The GLX roofs rise toward both outer edges from a central spine.
    if (glx) {
      const middle = (edge + wall) / 2, rise = id === "place-esomr" ? .9 : 2.1;
      const outside = id === "place-unsqu" && k < -1;
      if (outside) {
        rail(a, b, wall, h, 0x222a31, 1.2);
        return;
      }
      const root = middle - .8;
      box(center - 1.12, center + 1.12, root, root + 2.1, h, h + 1.57, 0xaba79d);
      box(center - .57, center + .57, root + .44, root + 1.57, h + 1.57, ceiling, post);
      for (const x of [root + .35, root + 1.55])
        box(center - .69, center + .69, x, x + .14, h + 1.57, ceiling, 0xddd9cd);
      box(a, b, middle - .8, middle + .8, ceiling - .79, ceiling, post);
      for (const end of [edge + .17, wall - .17]) {
        const factor = end - middle;
        cover(a, b, middle, ceiling, end, ceiling + rise, fascia);
        linear(a, b, end, ceiling + rise - .62, ceiling + rise, 0x6a6b66);
        for (const u of [.25, .52, .78]) {
          const x = middle + factor * u, y = ceiling + rise * u;
          box(a, b, x, x + .18, y - .26, y, 0x878882);
        }
        body.quad(at(center - .37, middle, ceiling - 1), at(center - .37, middle, ceiling),
          at(center - .37, end, ceiling + rise), at(center - .37, end, ceiling + rise - .53), post);
      }
      if (k === -1 || k === 2) {
        // Freestanding wayfinding panels. Include the route stripe and
        // schematic diagram, without copying the station map.
        const x = wall - 3;
        for (const u of [center - 3.25, center + 3.25]) box(u, u + .21, x, x + .32, h, h + 7.4, 0x2b3839);
        box(center - 3.15, center + 3.15, x, x + .39, h + 1.3, h + 7.4, 0xf2eee4);
        linear(center - 3.15, center + 3.15, x - .04, h + 6.54, h + 7.4, paint);
        linear(center - 2.46, center + 2.46, x - .02, h + 3.6, h + 3.81, 0x236d4a);
        for (let u = center - 2.43; u < center + 2.5; u += 1.17)
          linear(u, u + .14, x - .04, h + 3.42, h + 4.04, 0x263947);
        if (id === "place-unsqu") box(center + 3.9, center + 4.58, x, x + .9, h, h + 7.7, 0x225e84);
      }
      return;
    }
    // Charles/MGH leaves a long stretch with a black open railing and
    // red waist rail. Science Park has a green-framed windbreak.
    const open = charles ? k > 2 : k > 1;
    rail(a, b, wall, h, charles ? 0x263139 : post, charles ? .51 : 2);
    if (charles) linear(a, b, wall - .07, h + 2.7, h + 3.61, paint);
    if (open) return;
    for (let u = a; u < b - .25; u += 4.85)
      box(u, u + .24, wall, wall + .37, h, ceiling, post);
    if (science) {
      linear(a, b, wall + .15, h + 1, h + 3.63, tile);
      box(a, b, wall - .3, wall + .46, h + 7.05, h + 8.46, post);
    }
    box(center - .5, center + .5, wall - .83, wall + .38, h, ceiling, post);
    box(center - .4, center + .4, edge + 1, wall, ceiling - .86, ceiling, post);
    box(a, b, edge + .9, edge + 1.4, ceiling - .96, ceiling + .18, fascia);
    cover(a, b, edge + 1.18, ceiling, wall + .42, ceiling, fascia);
    if (charles && k === 2) {
      box(center, center + 1.4, wall - .84, wall + .4, h, ceiling + 2.28, tile);
      box(center, center + 1.4, edge + .86, wall + .4, ceiling + .4, ceiling + 2.28, tile);
    }
  }

  const bays = Math.floor(half / spacing);
  for (let k = -bays; k <= bays; k++) {
    const center = d + k * spacing;
    const a = k === -bays ? d - half : center - spacing / 2;
    const b = k === bays ? d + half : center + spacing / 2;
    floor(a, b);
    if (below) interior(a, b, center, k);
    else openPlatform(a, b, center, k);
    const open = charles && k > 2 || science && k > 1 || id === "place-unsqu" && k < -1;
    if (!open) {
      const y = (davis ? 17 : porter ? 22.68 : ceiling) - (kendall ? 2.2 : 1.2);
      box(a + 1, b - 1, 9, 9.72, y, y + .28, 0xfff9e1);
      strip(a + 1.2, b - 1.2, 9.03, y - .04, 9.69, y - .04, 0xfffef2);
      if (k === 0 || k === -2) {
        sign(center + 6, 11.1, h + 8.7, true);
        for (const t of [center + 1.8, center + 10])
          box(t, t + .14, 11.24, 11.43, h + 9.46, y + .5, 0x343a3b);
      }
    }
    if (k % 2 && Math.abs(k) < bays) seat(center - 4.7);
  }

  // Leave the car's sightline open at rest. Use the projected center of
  // the chosen seat, on either directional alignment, for the nearest name.
  const bySeat = cabin.ahead - side * (panelX - cabin.offset) * Math.tan(cabin.turn);
  for (let offset = bySeat - 2 * spacing * bays; offset < half - 8; offset += 2 * spacing) {
    if (offset < -half + 8) continue;
    const a = d + offset;
    sign(a, panelX, h + 5.53);
    if (!below || island || stacked) for (const t of [a - width * .42, a + width * .42])
      box(t, t + .15, panelX + .1, panelX + .33, h, h + 6.35, 0x454d4e);
  }

  // Distinct changes in level. Ramps and landings are a visual guide,
  // not an interior route planner.
  if (harvard) {
    const low = platform.id === "70068" ? h - 14.6 : h;
    for (let i = 0; i < 16; i++) {
      const a = d - 176 + 7 * i, y = low + i * .91, z = y + .91;
      body.quad(at(a, 21, y), at(a, 28, y), at(a + 7, 28, z), at(a + 7, 21, z), paving);
      body.quad(at(a, 21, y - 1), at(a, 21, y + 3), at(a + 7, 21, z + 3), at(a + 7, 21, z - 1), post);
      body.quad(at(a, 20.9, y + 2.6), at(a, 20.9, y + 2.8), at(a + 7, 20.9, z + 2.8), at(a + 7, 20.9, z + 2.6), 0xbcb1a0);
    }
  } else if (below) {
    const a = d - half + (davis ? 105 : 13), n = davis ? 27 : 17;
    for (let i = 0; i < n; i++) {
      const y = h + .58 * (i + 1);
      box(a + i, a + i + 1, 13.9, 22, h, y, 0x938f86);
      for (const x of [13.9, 21.75]) {
        linear(a + i, a + i + 1, x, y, y + 2.7, davis ? 0x306764 : 0x8a8c8a);
        box(a + i, a + i + 1, x, x + .25, y + 2.7, y + 2.92, 0xbabbb5);
      }
    }
    if (davis) {
      box(a + n, a + n + 24, 9, 37, 17.65, 18.9, 0x726456);
      rail(a + n, a + n + 24, 9, 18.9, post);
    }
  }
  body.finish();
  roof.finish();
}
