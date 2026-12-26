import { center, centralPath } from "./central-paths.mjs";

// Rotate the same paths used in 3D so Mass Ave reads left to right.
const angle = Math.atan2(4, 5);
const ink = "#263752", teal = "#176e7b", cream = "#fffaf1";
const colors = { car: ink, bus: "#874f61", truck: "#ad5b23", articulated: "#ad5b23", bike: teal };

function trace(path) {
  const line = new Path2D(), start = path.at(-path.before);
  // Continue the street edges beyond the replay limits on wide screens.
  line.moveTo(start.x - 800 * start.dx, -start.y + 800 * start.dy);
  for (let d = -path.before; d < path.after; d += 3) {
    const p = path.at(d);
    line.lineTo(p.x, -p.y);
  }
  const end = path.at(path.after);
  line.lineTo(end.x, -end.y);
  line.lineTo(end.x + 800 * end.dx, -end.y - 800 * end.dy);
  return line;
}

export function planView(canvas) {
  const c = canvas.getContext("2d");
  const roads = new Path2D(), bikes = new Path2D(), movements = new Map();
  for (const key of ["EN", "EW", "NS", "NW", "SE", "SN", "WE", "WS"]) {
    const path = centralPath(key[0], key[1], "car"), line = trace(path);
    roads.addPath(line);
    bikes.addPath(trace(centralPath(key[0], key[1], "bike")));
    movements.set(key, { line, path });
  }
  const orient = () => {
    c.rotate(-angle);
    c.translate(-center[0], center[1]);
  };
  const stroke = (line, color, width) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(line);
  };

  return function draw(actors, route = "") {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
    if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
    const scale = Math.min(w / 306, h / 244);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = "#dae6dd";
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    c.scale(scale, scale);
    c.save();
    orient();
    c.lineCap = c.lineJoin = "round";
    for (const [edge, color] of [[16, cream], [2, "#9baea9"], [0, "#bac7c6"]]) {
      stroke(roads, color, 18 + edge);
      stroke(bikes, color, 9 + edge);
    }
    stroke(bikes, "#93bbb2", 4.6);
    c.restore();
    // Schematic crossings in the rotated street grid, drawn below the vehicles.
    c.fillStyle = cream;
    for (const [x, y, n, vertical] of [
      [-16, -43, 7, false], [-35, 45, 13, false],
      [-58, -20, 12, true], [36, -24, 12, true],
    ]) {
      for (let i = 0; i < n * 4; i += 4) {
        if (vertical) c.fillRect(x - 4, y + i, 8, 1.7);
        else c.fillRect(x + i, y - 4, 1.7, 8);
      }
    }
    orient();
    for (const [key, { line, path }] of movements) {
      if (route && route !== key) continue;
      if (route) stroke(line, "#f8d484", 9);
      const p = path.at(route ? 0 : -path.stop - 22);
      c.save();
      c.translate(p.x, -p.y);
      c.rotate(Math.atan2(-p.dy, p.dx));
      c.beginPath();
      c.moveTo(-2, -2.3);
      c.lineTo(1.5, 0);
      c.lineTo(-2, 2.3);
      c.strokeStyle = route ? ink : cream;
      c.lineWidth = 1.4;
      c.stroke();
      c.restore();
    }
    for (const a of actors) {
      c.save();
      c.translate(a.x, -a.y);
      c.rotate(Math.atan2(-a.dy, a.dx));
      const width = Math.max(a.width, 4 / scale), length = Math.max(a.length, width * 1.5);
      c.beginPath();
      c.roundRect(-length / 2, -width / 2, length, width, width * 0.34);
      c.fillStyle = colors[a.kind];
      c.fill();
      c.lineWidth = 1 / scale;
      c.strokeStyle = cream;
      c.stroke();
      c.fillStyle = cream;
      c.fillRect(length / 2 - width * 0.54, -width * 0.3, width * 0.2, width * 0.6);
      c.restore();
    }
    c.restore();

    const size = w < 545 || h < 300 ? 12 : 15;
    c.font = '600 ' + size + 'px Instrument, system-ui, sans-serif';
    c.textBaseline = "middle";
    function label(leg, name, left, y) {
      const x = Math.min(w - c.measureText(name).width - size * (leg === "S" ? 2.35 : 3), left);
      c.fillStyle = route.includes(leg) ? ink : teal;
      c.beginPath();
      c.arc(x + size * 0.8, y, size * 0.8, 0, 2 * Math.PI);
      c.fill();
      c.textAlign = "center";
      c.fillStyle = route.includes(leg) ? "#f8d484" : cream;
      c.fillText(leg, x + size * 0.8, y);
      c.textAlign = "left";
      c.fillStyle = ink;
      c.fillText(name, x + size * 2, y);
    }
    label("N", "Prospect St", w / 2 + 28 * scale, size * 1.9);
    label("W", "Mass Ave", size, h / 2 + 38 * scale + size);
    label("E", "Mass Ave", w, h / 2 - 38 * scale - size);
    // The route chip sits above the caption on phones and beside it on wider screens.
    const inset = route && matchMedia("(min-width: 761px)").matches ? 66 : size * 1.9;
    label("S", "Central Sq", Math.max(232, w / 2 + 28 * scale), h - inset);
  };
}
