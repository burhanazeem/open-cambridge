// Holworthy Terrace. The March photographs show unfinished walls. In
// October the same corner lights look out on a paved court with two
// different claddings, cedar landings and a low box at the end house.
import { site, ground } from "./neighborhood-east-joinery.mjs";
import { courtShell } from "./neighborhood-erie-shell.mjs";
import { pivot, planter } from "./neighborhood-joinery.mjs";
import { rail } from "./district-stonework.mjs";

const siding = 0x60656b, rib = 0x676975, bay = 0x637679, pale = 0xb4aca2;
const fourDeck = 23.05, fourTop = 33.68, eightDeck = 25.13, eightTop = 36.58;
const common = {
  sourceDate: null, sourcePeak: null, sourceHeight: null,
  requiresTerrain: true, keepSummerRoof: true, fittedFallback: shell,
  upper: true, section: true, groundSection: "piers", minH: 2.2, minW: 0.8,
  roof: 0xdbd9d1, paintedYard: true,
};
export const terrace = {
  18126: site("279-35", "4–6 Holworthy Terrace", "wood", siding, 3, 346.91, "residential", {
    ...common, height: fourTop, frontWidth: 15.12,
    ring: "[[[-105513,-3859,-105053,-3752,-104999,-3967,-105094,-3990,-105079,-4063,-105339,-4120,-105353,-4052,-105461,-4076]]]",
    sourceParcels: "[[8793,96.6252],[10897,3.3748]]",
    courtView: [-10494.469, -352.147, -10518.773, -384.494], courtHeight: 12.7,
    exteriorSource: {
      label: "City of Cambridge · 4 and 6 Holworthy Terrace",
      url: "https://data.cambridgema.gov/resource/9qm7-wbdc.json?id=290017",
    },
    exteriorNote:
      "One footprint contains both houses. The two City address points sit just outside it. October 2026 photos show the recessed entries, corner windows and two roof terraces. The stair heights, hidden rear wall and roof lines are estimates. The laser survey predates construction.",
  }),
  18125: site("279-41", "8 Holworthy Terrace", "wood", siding, 3, 77.36, "residential", {
    ...common, height: eightTop, frontWidth: 14.55,
    ring: "[[[-105801,-3335,-105538,-3276,-105503,-3415,-105542,-3424,-105528,-3480,-105477,-3471,-105449,-3610,-105501,-3621,-105492,-3654,-105699,-3704,-105753,-3463,-105777,-3468]]]",
    sourceParcels: "[[10897,100]]",
    courtView: [-10526.46, -362.461, -10555.769, -350.589], courtHeight: 13.46,
    exteriorSource: {
      label: "City of Cambridge · approved description for 8 Holworthy Terrace",
      url: "https://data.cambridgema.gov/resource/9qm7-wbdc.json?id=1145216",
    },
    exteriorNote:
      "The active permit is filed at 6 but names 8 in the approved work. The March and October 2026 views show the suspended hood and corner bay. Roof heights, unseen walls and stair fit are estimates. The laser survey predates construction.",
  }),
};

// First segment of each City ring runs along the north wall. Measure
// east, then south. Keep the void beneath each porch and cantilever.
function shell(b) {
  const st = terrace[b[4]];
  if (!st || b[0] !== st.id || b[2] !== "BLDG" || b[1] !== null || b[6] ||
      JSON.stringify(b[3]) !== st.ring || JSON.stringify(b[5]) !== st.sourceParcels) return;
  const [x, y, X, Y] = b[3][0][0];
  const axis = { vertices: [x / 10, y / 10, 0, X / 10, Y / 10, 0], floor: 0 };
  const patches = [];
  function block(a, c, d, e, height, base = 0) {
    patches.push([[[a, -e], [c, -e], [c, -d], [a, -d]], () => height, base]);
  }
  if (st === terrace[18126]) {
    block(0, 5.65, 0, 5.62, fourDeck, 12.58);
    block(0, 5.65, 5.62, 22.26, fourDeck);
    block(5.65, 11.14, 0, 22.26, fourDeck);
    block(11.14, 14.97, 0, 3.62, fourDeck);
    block(14.97, 32.11, 1.64, 3.62, fourDeck);
    block(32.11, 37.76, 0, 3.62, fourDeck);
    block(11.14, 37.76, 3.62, 29.48, fourTop);
    block(37.76, 41.58, 0, 22.26, fourDeck);
    block(41.58, 47.23, 0, 5.62, fourDeck, 12.58);
    block(41.58, 47.23, 5.62, 22.26, fourDeck);
  } else {
    block(1.88, 23.32, 0, 5.12, eightDeck);
    block(1.88, 23.32, 5.12, 21.96, eightTop);
    block(1.88, 15.49, 21.96, 38.08, eightDeck);
    block(15.49, 23.32, 21.96, 35.82, eightDeck);
    // The high overhang closes the plan at parapet level only.
    block(15.49, 23.32, 35.82, 38.08, eightDeck, 24.38);
    block(-0.43, 1.88, 0, 13.54, eightDeck, 14.31);
    block(23.32, 27.32, 0, 14.35, 15.14, 3.71);
    block(23.32, 24.84, 21.27, 35.82, 24.4, 3.69);
  }
  return courtShell(axis, 0, 0, 1, patches);
}

const black = 0x242529, aluminum = 0x424449, shadow = 0x373b40, cap = 0x56575b;
const rain = 0x393c40, cedar = 0x934f32, tread = 0xa86544, bronze = 0xc48351;
const concrete = 0xa7a098, paleWood = 0xcca375, quarter = Math.PI / 2;

// Each light gets its own reflection. Leave the upper and lower halves
// of operable leaves unequal, with the meeting rail at the observed level.
function sash(p, a, b, bottom, top, rails = [], split) {
  const x = (a + b) / 2, w = b - a, h = top - bottom;
  p.box(x, bottom - .066, .123, w + .132, h + .132, .181, shadow);
  p.box(x, bottom, .224, w, h, .072, black);
  const ends = [a, ...rails, b];
  for (let j = 1; j < ends.length; j++) {
    const left = ends[j-1], right = ends[j];
    const levels = split && split[0] === j ? [bottom, split[1], top] : [bottom, top];
    for (let t = 1; t < levels.length; t++)
      p.glass((left + right) / 2, levels[t-1] + .11, .29,
        right - left - .22, levels[t] - levels[t-1] - .22, 0);
  }
  p.box(x, bottom - .083, .196, w + .19, .083, .324, aluminum);
}
function face(p, left, right, low, high, shade, pitch = 0) {
  p.box((left + right) / 2, low, .041, right-left, high-low, .118, shade);
  if (pitch) for (let s = left + pitch; s < right - .13; s += pitch)
    p.box(s, low, .108, .042, high-low, .046, shadow);
}
function lamp(p, x, h) {
  p.box(x, h, .185, .225, .7, .26, black);
  for (const t of [h, h + .65]) p.box(x, t, .23, .213, .049, .196, 0xffe0a5);
}
function edge(p, a, b, h, depth, shade = cap) {
  const x = (a+b)/2, w = b-a;
  p.box(x, h - .61, depth/2, w, .59, depth, shade);
  p.box(x, h - .156, depth, w + .088, .173, .134, black);
  p.box(x, h - .69, depth/2, w, .086, depth - .084, pale);
}
function parapet(p, a, b, low, top) {
  const mid = (a+b)/2, w = b-a;
  p.box(mid, low-.08, -.21, w, top-low-.02, .52, siding);
  p.box(mid, top-.18, -.21, w+.09, .202, .73, aluminum);
  for (let x = a+.24; x < b; x += 3.18)
    p.box(x, low, .082, .075, top-low-.15, .081, shadow);
}
function balusters(f, p, a, b, z, y, end = y, height = 3.08) {
  const n = Math.ceil((b-a)/(f.fine ? .4 : .86));
  for (let j = 0; j <= n; j++) {
    const t = j/n, post = j === 0 || j === n || j === Math.round(n/2);
    p.box(a+(b-a)*t, y+(end-y)*t + (post ? -.11 : .155), z, post ? .089 : .037,
      height - (post ? -.123 : .161), post ? .099 : .052, black);
  }
  for (const u of [.168, height]) rail(p, a, y+u, b, end+u, z, .079, .107, black);
}

// The offsets are relative to the individual wall. Read the terrain in
// the unturned court frame so that the bottom step also fits on the hill.
function stairs(f, p, x, w, start, run, top, n, metal, foot = ground(f, ...p.point(x, start+run))) {
  const rise = (top-foot)/n;
  const going = run/(n-1);
  for (let j = 1; j < n; j++) {
    const d = start + run - (j-.5)*going;
    p.box(x, foot-.42, d, w, rise*j+.38, going+.014, cedar);
    p.box(x, foot+rise*j-.096, d+.034, w+.058, .096, going+.099, tread);
  }
  for (const side of [-1, 1]) {
    const q = pivot(p, x+side*(w/2-.077), start+run, quarter);
    rail(q, 0, foot+rise-.104, run, top-.104, side*.1, .202, .112, cedar);
    if (metal && (metal === true || metal === side)) balusters(f, q, .03, run, 0, foot+rise, top);
  }
}
function pine(p, a, b, y, z, h) {
  const x = (a+b)/2, w = b-a;
  p.box(x, y, z, w, h, .113, paleWood);
  const count = Math.ceil(w/.58);
  for (let j = 1; j < count; j++)
    p.box(a+w*j/count, y, z+.059, .018, h, .022, 0x976f4c);
  for (const s of [-1, 1])
    p.box(x+s*(w/2-.052), y, z, .099, h+.024, .144, cedar);
}

// No. 4 is numbered on the corner post. Both doors are further in,
// perpendicular to the end-wall glazing and below a cedar-lined roof.
function entry(f, p, east) {
  const top = east ? 4.02 : 4.28, x = 2.825;
  const jamb = east ? .34 : 5.31;
  const a = east ? 1.03 : .74, b = east ? 4.61 : 4.12;
  face(p, 0, 5.65, top, 12.58, bay, f.fine ? .48 : 0);
  sash(p, a, b, top+.13, 11.91);
  p.box(east ? b-.24 : a+.24, top+2.73, .38, .085, 1.13, .157, bronze);
  p.box(x, -.55, 2.818, 5.65, top+.35, 5.64, concrete);
  p.box(x, top-.22, 2.842, 5.72, .22, 5.72, cedar);
  if (f.fine) for (let j = 0; j < 11; j++)
    p.box(x, top-.029, .26+j*.512, 5.65, .038, .469, tread);
  p.box(jamb, top, 5.341, .638, 12.6-top, .634, cap);
  p.box(x, 12.424, 2.945, 5.76, .156, 5.96, cedar);
  p.box(x, 12.434, 5.69, 5.96, 1.22, .54, cap);
  p.box(x, 13.373, 5.95, 5.98, .295, .18, aluminum);
  p.column(x, 12.261, 2.41, .674, .184, black);
  p.column(x, 12.233, 2.41, .507, .034, 0xffdb95);
  const side = pivot(p, jamb, 5.34, east ? quarter : -quarter);
  const start = east ? .28 : -5.03;
  balusters(f, side, start, start + 4.75, .154, top, top, 2.95);
  if (f.fine) {
    const inside = pivot(p, east ? 5.65 : 0, 0, east ? -quarter : quarter);
    const left = east ? .27 : -5.39, right = left+5.12;
    face(inside, left-.27, right+.24, top, 12.51, bay, .511);
    rail(inside, left, top+(east ? 2.84 : .94), right, top+(east ? .94 : 2.84), .21, .117, .148, tread);
    for (const u of [.12, .87])
      inside.box(left+u*5.12, top+.82+1.9*(east ? 1-u : u), .116, .066, .14, .26, black);
    if (!east) planter(p, 4.36, top, 3.43, 1.39, paleWood, 0x608b44);
  }
  if (east) p.sign(jamb, 10.18, 5.687, .699, .98, "4", null, bronze);
  stairs(f, p, x, 5.12, 5.71, east ? 4.74 : 3.18, top, east ? 6 : 4, false);
}

// All of the linked walls share the axes of the court recess. Work from
// the east end toward the west so that the panes turn around both corners.
function paired(f, pen) {
  const north = (x, d) => pivot(pen, 32.11-x, 1.64-d, 0);
  const south = (x, d) => pivot(pen, 32.11-x, 1.64-d, Math.PI);
  const end = (east, x, d) => pivot(pen, 32.11-x, 1.64-d, east ? -quarter : quarter);
  const wall = north(47.23, 0);
  const floor = 3.59;
  // The upper hall and two split lights are set back from the doorways.
  const middle = north(32.11, 1.64);
  face(middle, 0, 17.14, floor, fourDeck, bay, f.fine ? .63 : 0);
  for (const [a, b] of [[2.63,5.41],[5.95,8.26],[8.87,11.53],[12.03,14.06]])
    sash(middle, a, b, 6.16, 11.42);
  for (const [a, b] of [[.61,3.83],[4.27,7.88],[9.24,12.62],[13.06,16.28]])
    sash(middle, a, b, 15.38, 21.68);
  for (const x of [1.32, 8.57, 15.76]) lamp(middle, x, 8.68);
  // Low pale screens sit in the recess, clear of the two stairs.
  if (f.fine) {
    for (let i = 0; i < 6; i++) {
      const a = i*2.846+.055, x = a + (i%2 ? .187 : 2.615);
      const y = ground(f, a+1.4, 2.06);
      pine(middle, a, a+2.793, y-.164, 2.06, 4.49);
      for (const v of [.41, 3.79]) middle.box(x, y+v, 2.166, .328, .115, .105, black);
    }
  }
  face(wall, 5.65, 14.97, floor, 22.94, rib, f.fine ? .46 : 0);
  for (const [a, b] of [[0, 5.65],[41.58,47.23]]) face(wall, a, b, 12.61, 22.96, rib);
  for (const [a, b] of [[5.65,14.97],[32.11,41.58]]) {
    face(wall, a, b, -.35, floor, concrete);
    lamp(wall, a < 6 ? 9.61 : 36.92, 8.49);
  }
  face(wall, 32.11, 37.1, floor, 13.1, rib, f.fine ? .51 : 0);
  sash(wall, .57, 3.31, 13.76, 21.56, [], [1, 16.29]);
  sash(wall, 8.48, 11.06, 15.23, 21.37, [], [1, 19.79]);
  sash(wall, 11.54, 14.26, 6.57, 11.71);
  sash(wall, 32.92, 35.52, 6.59, 11.78);
  sash(wall, 35.86, 38.56, 15.54, 21.53);
  sash(wall, 44.04, 46.61, 13.73, 21.54, [], [1, 16.14]);
  sash(wall, 7.15, 10.73, 1.28, 3.19, [8.94]);
  if (f.fine)
    for (const x of [3.72, 7.86, 11.39, 12.1, 35.67, 38.99, 41.24, 43.65]) {
      const base = x < 5.65 || x > 41.58 ? 13.6 : 3.63;
      wall.box(x, base, .133, .083, 23-base, .079, shadow);
    }

  for (const east of [true, false]) {
    const off = east ? 0 : 41.58;
    entry(f, north(47.23-off, 5.62), east);
    const side = end(east, east ? 47.23 : 0, east ? 22.26 : 0);
    const s = t => east ? 22.26-t : t;
    const strip = (a, b, low, high, color) => face(side, Math.min(s(a), s(b)), Math.max(s(a), s(b)), low, high, color);
    strip(5.62, 22.26, -.62, floor, concrete);
    strip(5.62, 11.98, floor, 12.58, bay);
    strip(0, 7.16, 13.62, 21.94, rib);
    side.box(s(6.02), 12.47, .13, 12.21, 1.11, .452, cap);
    side.box(s(6.02), 13.47, .256, 12.29, .214, .244, aluminum);
    if (east) {
      sash(side, 17.14, 21.68, 13.76, 21.56);
      sash(side, 10.91, 16.25, 6.59, 11.78, [12.92]);
      sash(side, 2.26, 4.44, 13.92, 21.41, [], [1, 16.29]);
      sash(side, 6.06, 8.37, 13.92, 21.41);
      sash(side, .69, 6.47, 4.13, 11.42, [3.69]);
      sash(side, 7.04, 8.77, 6.59, 11.42);
    } else {
      sash(side, .61, 6.59, 13.73, 21.54, [4.34], [2, 16.14]);
      sash(side, 6.01, 11.64, 6.54, 11.68, [9.59]);
      strip(13.81, 22.22, 13.58, 21.98, bay);
      sash(side, 13.91, 15.62, 13.91, 21.46, [], [1, 16.21]);
      sash(side, 17.72, 21.81, 13.91, 21.46);
      sash(side, 13.91, 19.49, 4.53, 11.85, [16.77]);
      sash(side, 19.91, 21.61, 7.81, 11.85);
      sash(side, 5.87, 11.47, 2.56, 3.87, [7.74, 9.63]);
      balusters(f, side, 5.72, 11.97, 1.52, 2.17, 2.1, 1.97);
      for (const d of [5.72, 11.97]) balusters(f, pivot(side,d,1.52,quarter), 0, 1.46, 0, 2.16, 2.16, 1.97);
    }
    lamp(side, s(12.65), 8.49);
    if (f.fine) {
      for (const d of [1.43, 3.78, 6.31, 8.56, 10.89, 13.37, 15.72, 17.79, 19.96, 21.98])
        side.box(s(d), 21.99, .126, .066, 3.95, .094, rain);
      for (const d of [8.98, 11.87, 13.39]) side.box(s(d), 13.59, .122, .072, 8.42, .092, rain);
    }
    // The deck faces the end wall at each address. On the west a
    // smaller raised landing returns to the low platform over the lawn.
    garden(f, side, east, north(54.89, 13.48));
    parapet(side, 0, 22.26, fourDeck, 26.19);
    edge(side, -.29, 22.55, 26.32, 1.48);
    const back = south(east ? 37.76 : 0, 22.26);
    const w = east ? 9.47 : 11.14;
    face(back, 0, w, -.33, floor, concrete);
    parapet(back, 0, w, fourDeck, 26.19);
    edge(back, -.17, w+.17, 26.32, .62);
    const sideRoom = end(east, east ? 37.76 : 11.14, east ? 29.48 : 0);
    face(sideRoom, east ? 0 : 3.62, east ? 25.86 : 29.48, fourDeck, fourTop-.43, rib, f.fine ? .72 : 0);
    if (east) {
      sash(sideRoom, 8.7, 14.67, 23.2, 30.95, [11.66]);
      sash(sideRoom, 18.82, 24.55, 26.92, 30.95);
      lamp(sideRoom, 15.51, 28.57);
    } else {
      sash(sideRoom, 4.46, 10.56, 23.2, 30.94, [7.56]);
      sash(sideRoom, 13.04, 19.43, 26.75, 30.94);
      sash(sideRoom, 20.09, 22.38, 26.75, 30.94);
      lamp(sideRoom, 11.42, 28.57);
    }
    edge(sideRoom, east ? -.41 : 3.11, east ? 26.34 : 30.04, fourTop, .86);
  }
  for (const [a,b] of [[0,14.97],[32.26,47.23]]) {
    parapet(wall, a, b, fourDeck, 26.19);
    edge(wall, a-.27, b+.27, 26.32, .94);
  }
  parapet(middle, 0, 17.14, fourDeck, 25.76);
  for (const [x, angle] of [[14.97,-quarter],[32.26,quarter]])
    parapet(pivot(wall, x, angle<0 ? -1.66 : 0, angle), 0, 1.66, fourDeck, 26.19);
  // Close the otherwise disconnected strip of paving between the two
  // set-back doors and the paved private way. Keep the lawn at each end.
  pen.apron([[-23.62,1.64],[32.11,1.64],[32.11,8.31],[-23.62,8.31]], 0xaaa9a6);
  pen.apron([[-23.62,-6.42],[-15.12,-6.42],[-15.12,1.64],[-23.62,1.64]], 0xa09e9c);
  pen.apron([[-39.06,8.31],[32.11,8.31],[32.11,19.4],[-39.06,19.4]], 0xa5a5a4);
  pen.apron([[32.11,-11.1],[37.07,-11.1],[37.07,1.64],[32.11,1.64]], 0xaaa9a6);
  // The City centerline has no surface polygon. Follow its paved
  // portion on the second lot up to the inside edge of sidewalk 752.
  // Leave the fence to the north and the neighboring drive untouched.
  pen.apron([[-39.06,19.4],[11.97,19.4],[11.92,26.26],[-39.06,26.26]], 0x93908b);
  pen.apron([[-39.06,8.31],[-97.88,8.11],[-97.59,26.44],[-39.06,26.26]], 0x898785, false, "asphalt");
  // The light gravel shoulder turns the corner between the pickets
  // and the approach to 8, just beyond the room for vehicles.
  pen.gravel?.([[-4,26.26,27.91], [10.7,26.26,28.25], [11.92,26.26,28.25]],
    0xb6ab9b, [true,false,false,false]);
  pen.gravel?.([[10.7,28.25,34.8], [11.92,28.25,34.8]],
    0xb6ab9b, [false,false,false,true]);
  // Narrow dark trench drain across the paving at the uphill stair.
  pen.apron([[27.4,5.85],[27.58,5.85],[27.58,15.65],[27.4,15.65]], 0x454246, false, "stripe");
  pen.apron([[27.58,5.85],[30.86,5.85],[30.86,7.34],[27.58,7.34]], 0x39393e, false, "stripe");
  const upper = north(37.76, 3.62);
  face(upper, 0, 26.62, fourDeck, fourTop-.52, rib, f.fine ? .79 : 0);
  edge(upper, -.88, 27.5, fourTop, .99);
  const rear = south(11.14, 29.48);
  face(rear, 0, 26.62, -.61, floor, concrete);
  edge(rear, -.85, 27.47, fourTop, .92);
}

function garden(f, side, east, run) {
  const x = east ? 4.32 : 17.94, z = east ? 3.86 : 2.46;
  const w = east ? 8.91 : 9.52;
  side.box(x, -.68, z, w, east ? 4.25 : 3.21, 2*z, cedar);
  side.box(x, east ? 3.56 : 2.51, z, w+.1, .126, 2*z+.07, tread);
  if (!east) {
    side.box(17.95, 2.54, 1.29, 7.58, 1.46, 2.59, cedar);
    side.box(17.95, 3.98, 1.29, 7.65, .11, 2.62, tread);
    stairs(f, side, 15.85, 3.29, 2.62, 2.04, 4.08, 3, 1, 2.636);
    balusters(f, side, 17.53, 21.63, 2.48, 4.08);
    balusters(f, pivot(side, 21.63, 2.48, quarter), 0, 2.34, 0, 4.08);
    return;
  }
  stairs(f, run, 1.63, 3, 0, 5.6, 3.68, 7, false);
  pine(side, -.08, 8.89, 3.68, 7.66, 4.43);
  pine(run, 3.23, 7.51, 3.69, .07, 4.39);
  const foot = ground(f, ...run.point(1.63, 5.6));
  for (const depth of [4.51, 7.52]) {
    rail(side, 8.78, 6.81, 14.38, foot+3.62, depth, .19, .22, cedar);
    for (let i = 0; i <= 14; i++) {
      const width = i % 7 === 0 ? .234 : .098, floor = 3.68+(foot-3.68)*i/14;
      side.box(8.78 + .4*i, floor-.06, depth, width, 3.18+.49*i/14, width, cedar);
    }
  }
}

// No. 8. The porch sits on the long side of the house. The stair
// descends alongside the door, in the direction of the kitchen bay.
function canopy(f, front, landing, stair) {
  const top = 4.31;
  face(front, 0, 14.55, 3.69, 24.39, bay, f.fine ? .43 : 0);
  sash(front, 2.64, 12.86, top+.061, 13.67, [6.25, 9.78], [3, 7.41]);
  sash(front, 1.24, 7.06, 21.29, 23.63);
  front.box(5.83, 7.52, .361, .114, 1.29, .168, bronze);
  front.sign(1.96, 10.82, .198, .63, .92, "8", null, bronze);
  front.box(1.77, 7.09, .354, 1.41, .926, .478, cedar);
  front.box(1.77, 8.02, .36, 1.48, .113, .58, aluminum);
  front.box(1.77, 6.14, .227, .32, .54, .232, shadow);

  front.box(4.856, -.69, 2.293, 5.68, top+.58, 4.58, cedar);
  front.box(4.856, top-.176, 2.306, 5.76, .176, 4.65, tread);
  stairs(f, stair, 2.24, 4.42, 0, 5.54, top, 7, true);
  balusters(f, front, 2.09, 7.7, 4.43, top);
  balusters(f, landing, .21, 4.43, 0, top);
  if (f.fine) {
    const foot = ground(f, ...stair.point(2.24, 5.54));
    for (let i = 0; i < 9; i++) {
      const y = top-.25-i*.484;
      const last = 7.7+Math.min(5.54, 5.54*(top-y)/(top-foot));
      front.box((2.02+last)/2, y-.427, 4.628, last-2.02, .451, .111, i%3 === 0 ? cedar : tread);
    }
    front.box(2.02, -.27, 4.62, .157, top+.278, .162, cedar);
    for (let i = 0; i < 8; i++)
      landing.box(2.3, top-.69-i*.47, .016, 4.59, .44, .13, cedar);
    planter(front, .704, ground(f, ...front.point(.704, 1.41)), 1.41, 1.49, black, 0x719742);
  }
  // The lower face has three downlights. Two sloping tension rods end
  // on wall plates either side of the short window above the canopy.
  front.box(7.22, 14.18, 2.569, 14.82, 1.39, 5.16, cap);
  front.box(7.22, 14.07, 2.582, 14.89, .135, 5.213, tread);
  front.box(7.22, 15.29, 2.63, 15.03, .355, 5.43, aluminum);
  front.box(7.22, 15.58, 2.646, 15.08, .129, 5.46, black);
  for (const x of [3.29, 7.27, 11.29]) {
    front.column(x, 14.018, 3.746, .49, .064, black);
    front.column(x, 13.999, 3.746, .35, .023, 0xffda84);
  }
  for (const x of [1.69, 12.83]) {
    front.box(x, 19.72, .227, .366, .57, .229, black);
    front.box(x, 15.65, 4.86, .306, .16, .299, black);
    rail(pivot(front, x, 0, -quarter), .256, 19.94, 4.86, 15.71, 0, .062, .063, black);
  }
}

function eight(f, pen) {
  const east = (x,d) => pivot(pen, 35.82-d, x-23.32, 0);
  const west = (x,d) => pivot(pen, 35.82-d, x-23.32, Math.PI);
  const north = (x,d) => pivot(pen, 35.82-d, x-23.32, quarter);
  const south = (x,d) => pivot(pen, 35.82-d, x-23.32, -quarter);
  canopy(f, east(24.84,35.82), south(24.84,33.8), north(29.35,28.12));
  const side = east(23.32,35.82);
  face(side, 0, 35.82, -.53, 3.69, concrete);
  sash(side, 16.14, 18.96, 18.35, 24.17);
  sash(side, 29.39, 33.49, 17.25, 24.19);
  sash(side, 23.39, 26.28, 1.39, 3.34);
  for (const a of [21.47, 29.07, 33.93])
    side.box(a, 15.16, .136, .167, 9.91, .182, rain);
  const kitchen = east(27.32,14.35);
  face(kitchen, 0, 14.35, 3.71, 14.59, rib, f.fine ? .51 : 0);
  sash(kitchen, .73, 6.08, 8.06, 13.68, [2.79]);
  lamp(kitchen, 8.37, 10.68);
  edge(kitchen, -.51, 14.85, 15.17, .66);
  const reveal = south(23.32,14.35);
  face(reveal, 0, 4, 3.71, 14.53, rib, f.fine ? .51 : 0);
  sash(reveal, .42, 3.58, 8.06, 13.68);
  edge(reveal, -.08, 4.63, 15.17, .58);
  kitchen.box(7.175, 3.627, -1.95, 14.35, .102, 4.12, pale);
  side.box(7.29, 24.41, .709, 14.98, .669, 1.41, siding);
  face(south(23.32,35.82), 0, 1.52, 3.69, 24.39, bay);

  const corner = south(1.88,38.08);
  face(corner, 0, 13.61, -.59, 3.69, concrete);
  face(corner, 0, 4.29, 14.38, 24.51, bay, f.fine ? .51 : 0);
  sash(corner, .51, 2.83, 14.56, 23.94, [], [1, 17.56]);
  for (const x of [4.16, 10.21]) {
    sash(corner, x, x+1.96, 5.56, 12.96, [], [1, 7.89]);
    corner.box(x+1, 23.52, .229, 2.59, .241, .478, shadow);
  }
  for (const x of [7.36, 12.66]) {
    corner.box(x, 1.06, .323, .265, 22.95, .245, black);
    corner.box(x, 23.36, .24, .641, .617, .459, black);
    for (const y of [2.61, 12.42, 22.68]) corner.box(x, y, .285, .473, .101, .346, aluminum);
  }
  const garden = west(1.88,0);
  face(garden, 0, 38.08, -.53, 3.69, concrete);
  sash(garden, 5.72, 12.83, 4.1, 13.35, [9.34]);
  sash(garden, 21.59, 28.86, 7.31, 13.36, [24.51]);
  sash(garden, 31.27, 33.06, 5.06, 13.36);
  sash(garden, 33.59, 37.62, 5.06, 13.36);
  sash(garden, 27.44, 29.83, 14.56, 23.94, [], [1, 17.56]);
  sash(garden, 30.62, 37.62, 14.56, 23.94, [35.04]);
  for (const x of [13.71, 16.87, 20.41, 26.67, 30.26, 37.96])
    garden.box(x, 3.69, .126, .109, 21.35, .126, rain);
  lamp(garden, 15.28, 8.18);
  garden.box(8.24, -.64, 4.29, 10.48, 3.47, 8.58, cedar);
  garden.box(8.24, 2.816, 4.32, 10.59, .161, 8.68, tread);
  garden.box(8.24, .13, 9.09, 10.63, 2.355, .925, cedar);
  stairs(f, garden, 10.29, 3.69, .23, 2.16, 4.11, 3, false, 2.977);
  sash(garden, 21.67, 28.75, 2.06, 3.71, [25.23]);
  balusters(f, garden, 20.64, 29.77, 1.83, 1.36, 1.18, 2.18);
  for (const x of [20.64, 29.77])
    balusters(f, pivot(garden, x, 1.83, quarter), 0, 1.74, 0, x < 25 ? 1.36 : 1.18, undefined, 2.18);
  const wing = west(-.43,0);
  edge(wing, -.59, 14.13, eightDeck, .58);
  wing.box(6.77, 14.169, -1.15, 13.54, .165, 2.35, tread);
  sash(wing, 2.37, 6.06, 15.12, 23.94);
  sash(wing, 6.71, 13.08, 15.12, 23.94, [11.19]);
  sash(south(-.43,13.54), .42, 1.95, 15.12, 23.94, [], [1, 18.12]);

  // Deck on the south side of the upper room, and a narrow ledge at
  // the opposite end. The unobserved north wall has no invented entry.
  const upper = south(1.88,21.96);
  face(upper, 0, 21.44, eightDeck, eightTop-.5, rib, f.fine ? .61 : 0);
  sash(upper, 3.16, 12.32, 25.34, 33.87, [7.78]);
  sash(garden, 8.81, 14.32, 29.57, 32.48);
  edge(upper, -.83, 22.27, eightTop, 1.41);
  for (const q of [east(23.32,21.96), west(1.88,5.12)]) {
    face(q, 0, 16.84, eightDeck, eightTop-.53, rib, f.fine ? .61 : 0);
    edge(q, -.79, 17.69, eightTop, .89);
  }
  edge(north(23.32,5.12), -.83, 22.27, eightTop, .81);
  edge(north(23.32,0), -.34, 24.28, eightDeck, .49);
  const ends = east(23.32,38.08);
  for (const [p, a, b] of [[garden, 21.96, 38.08], [corner, 0, 21.44], [ends, 0, 16.12]]) {
    parapet(p, a, b, eightDeck, 29.02);
    edge(p, a-.48, b+.55, 29.13, .66);
  }
  // Join the court at the outside corner of the other house's pavers.
  const paving = points => pen.apron(points.map(([s,d]) => [35.82-d, s-23.32]), 0xaaa9a6);
  paving([[23.32,18.64],[36.63,18.64],[36.63,39.51],[23.32,39.62]]);
  paving([[1.86,38.08],[23.32,38.08],[23.32,39.62],[16.49,39.67],[16.63,57.43],[1.86,57.43]]);
  paving([[15.49,35.82],[23.32,35.82],[23.32,38.08],[15.49,38.08]]);
}

export function drawTerrace(f, pen) {
  if (f.front) {
    if (f.row === 18126) paired(f, pen);
    else eight(f, pen);
  }
  return true;
}
