// A car-free Harvard Square, drawn over the map as a what-if. Outline and modeled flows come from
// data/car-free-harvard-square.json (study: examples/car-free-harvard-square/README.md). Every
// "today" and "scenario" number is a model estimate for a weekday morning peak hour. Streets with a
// published count also carry it in "counts", with its date and source. Not a City plan.
export const DATA = "data/car-free-harvard-square.json";
export const CENTER = [-1960, -1600];
const MIN_CHANGE = 40;   // vehicles an hour, both directions. Smaller changes are not drawn.

let loading;
export function carFreeData() {
  loading ??= fetch(DATA).then(r => {
    if (!r.ok) throw Error("Missing car-free data");
    return r.json();
  }).catch(e => {
    loading = undefined;
    throw e;
  });
  return loading;
}

// "brattle" closes only the Brattle Street block, with JFK Street two-way. "car-free" closes the whole Square.
export const viewName = value => (["brattle", "car-free"].includes(value) ? value : "today");
// The outline, paving and openings of a version. Null for today's streets.
export const version = (data, view) => (view === "car-free" ? data : view === "brattle" ? data.brattle : null);
const flows = (street, view) => (view === "brattle" ? street.brattle : street.scenario);
const closed = (street, view) => (view === "brattle" ? street.brattle_closed : street.closed);
const total = flow => (flow[0] || 0) + (flow[1] || 0);
export const change = (street, view = "car-free") => total(flows(street, view)) - total(street.today);
const number = n => n.toLocaleString("en-US");

export function streetCard(street, view) {
  const lines = [];
  if (view !== "today" && closed(street, view))
    lines.push("Closed to cars in this version. Today about " + number(total(street.today)) + " vehicles an hour");
  else
    street.toward.forEach((to, i) => {
      const a = street.today[i] || 0, b = flows(street, view)[i] || 0;
      if (!to || (!a && (view === "today" || !b))) return;
      lines.push(to[0].toUpperCase() + to.slice(1) + "bound: about " +
        (view !== "today" ? number(a) + " → " + number(b) : number(a)) + " vehicles an hour");
    });
  if (!lines.length) lines.push("No car traffic in the model");
  lines.push("Model estimate, weekday morning peak");
  // Real counts on this street, kept apart from the model's own figure for today.
  for (const c of street.counts || [])
    lines.push((c.older ? "Older City count, " : "City count, ") + c.when + ": " + number(c.vehicles) + " " + c.toward +
      (c.older ? ", reduced before the model used it" : "") + (c.note ? ". " + c.note : ""));
  return { title: street.name, lines };
}

// How one street is drawn: a color and a width in feet, or null to leave it out.
export function streetStyle(street, view) {
  if (view === "today") return total(street.today) ? { color: "#52708a", feet: 5 + total(street.today) / 40 } : null;
  const d = change(street, view);
  if (closed(street, view) || Math.abs(d) < MIN_CHANGE) return null;
  return { color: d > 0 ? "#c8402f" : "#2f75b5", feet: 7 + Math.abs(d) / 11 };
}

export async function carFreeLayer() {
  const data = await carFreeData();
  const state = { view: "today" };
  let shown = [];

  function draw(ctx, W, H, x, y, z) {
    const screen = ([e, n]) => [W / 2 + (e - x) * z, H / 2 - (n - y) * z];
    const trace = line => line.forEach((p, i) => (i ? ctx.lineTo(...screen(p)) : ctx.moveTo(...screen(p))));
    ctx.save();
    ctx.lineJoin = ctx.lineCap = "round";
    const plan = version(data, state.view);
    if (plan) {
      ctx.beginPath();
      for (const poly of plan.area) for (const ring of poly) {
        trace(ring);
        ctx.closePath();
      }
      ctx.fillStyle = "#f5c542d9";
      ctx.fill("evenodd");
      ctx.strokeStyle = "#8a6200";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    if (state.view === "car-free")
      for (const lane of data.service_lanes || []) {
        ctx.beginPath();
        trace(lane.line);
        ctx.lineCap = "butt";
        ctx.strokeStyle = "#2b2b30";
        ctx.lineWidth = Math.max(2, lane.feet * z);
        ctx.stroke();
        if (z < 0.4) continue;
        const pts = lane.line.map(screen), gap = Math.max(1, Math.round(pts.length / 4));
        ctx.fillStyle = "#fffefa";
        for (let i = gap >> 1; i + 1 < pts.length; i += gap) {
          const [[a, b], [c, d]] = [pts[i], pts[i + 1]], r = lane.feet * z * 0.34, t = Math.atan2(d - b, c - a);
          ctx.beginPath();
          for (const [f, side] of [[1.3, 0], [-0.9, 0.95], [-0.9, -0.95]])
            ctx.lineTo((a + c) / 2 + r * (f * Math.cos(t) - side * Math.sin(t)), (b + d) / 2 + r * (f * Math.sin(t) + side * Math.cos(t)));
          ctx.fill();
        }
      }
    ctx.lineCap = "round";
    shown = [];
    const pen = data.streets.map(s => [s, streetStyle(s, state.view)]);
    for (const halo of [true, false])
      for (const [street, style] of pen) {
        if (!style) continue;
        const width = Math.max(1.6, Math.min(30, style.feet * z));
        ctx.beginPath();
        trace(street.line);
        ctx.strokeStyle = halo ? "#fffefa" : style.color;
        ctx.lineWidth = halo ? width + 2.5 : width;
        ctx.stroke();
      }
    for (const [street] of pen)
      if (plan || total(street.today)) shown.push([street, street.line.map(screen)]);
    if (state.view === "car-free")
      for (const part of data.southbound_buses) {
        ctx.beginPath();
        trace(part.line);
        ctx.lineCap = "butt";
        ctx.setLineDash([]);
        ctx.strokeStyle = "#fffefa";
        ctx.lineWidth = 6;
        if (!part.tunnel) ctx.stroke();
        if (part.tunnel) ctx.setLineDash([9, 6]);
        ctx.strokeStyle = "#1c2430";
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    ctx.restore();
  }

  function hit(a, b) {
    let best = null, near = 11;
    for (const [street, line] of shown)
      for (let i = 1; i < line.length; i++) {
        const [u, v] = line[i - 1], dx = line[i][0] - u, dy = line[i][1] - v;
        const t = Math.max(0, Math.min(1, ((a - u) * dx + (b - v) * dy) / (dx * dx + dy * dy || 1)));
        const d = Math.hypot(a - u - t * dx, b - v - t * dy);
        if (d < near) [near, best] = [d, street];
      }
    if (!best) return null;
    const card = streetCard(best, state.view);
    return { card, text: card.title + ": " + card.lines.join(". "), sources: [...new Map((best.counts || []).map(c => [c.url, [c.url, c.source]])).values()] };
  }
  return { data, state, draw, hit };
}
