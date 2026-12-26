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

export function planView(canvas, site) {
  const {center, yaw: angle} = site;
  const c = canvas.getContext("2d");
  const roads = new Path2D(), bikes = new Path2D(), movements = new Map();
  for (const {key, from, to, path, rows} of site.entries) {
    const line = trace(path);
    roads.addPath(line);
    if (rows.some(row => row.bike)) bikes.addPath(trace(site.path(from,to,"bike")));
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
    const scale = Math.min(w / 306, h / 244) / (site.scale || 1);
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
    const occupied = [];
    for (const {angle: bearing, label, keys} of site.axes) {
      const dx = Math.sin(bearing-angle), dy = Math.cos(bearing-angle);
      const half = c.measureText(label).width / 2 + 10;
      const r = Math.min((w/2 - half - 6) / Math.abs(dx), (h/2 - 22) / Math.abs(dy));
      const x = w/2 + r*dx, y = Math.min(h/2 - r*dy, h - (route ? 97 : 60));
      if (occupied.some(([u,v]) => Math.abs(x-u) < 2*half && Math.abs(y-v) < 27)) continue;
      occupied.push([x,y]);
      c.fillStyle = keys.has(route) ? "#f8d484" : cream;
      c.beginPath();
      c.roundRect(x-half,y-size,2*half,2*size,6);
      c.fill();
      c.textAlign = "center";
      c.fillStyle = ink;
      c.fillText(label,x,y);
    }
  };
}
