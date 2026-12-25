// Food and shop permits from data/storefronts.json: opening hours, map markers and the evidence
// card shared by the parcel map and the street view. No dependencies and no live requests.
//
// Hours come only from a matched OpenStreetMap opening_hours value. Without one, or with a form
// this reader does not understand, the state is "unknown". Hours are never guessed, and the free
// text filed on a permit is shown as written but never turned into open or closed.

const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ZONE = "America/New_York";

let formatter;
// The wall clock in Cambridge for an instant. weekday 0 is Monday.
export function cambridgeTime(date) {
  formatter ??= new Intl.DateTimeFormat("en-US", { timeZone: ZONE, hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
  const part = {};
  for (const p of formatter.formatToParts(date)) part[p.type] = +p.value;
  return { year: part.year, month: part.month, day: part.day, minutes: (part.hour % 24) * 60 + part.minute,
    weekday: (new Date(Date.UTC(part.year, part.month - 1, part.day)).getUTCDay() + 6) % 7 };
}

// "2026-12-28T13:00" read as Cambridge wall time, for checking another day. Null if malformed.
export function fromCambridge(text) {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(text || "");
  if (!m) return null;
  const wanted = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]);
  let at = wanted;
  for (let i = 0; i < 2; i++) {
    const t = cambridgeTime(new Date(at));
    at += wanted - (Date.UTC(t.year, t.month - 1, t.day) + t.minutes * 60000);
  }
  return new Date(at);
}

function dayInfo(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate(),
    weekday: (date.getUTCDay() + 6) % 7 };
}

// Massachusetts public holidays on their calendar dates. "major" marks the three days when
// regular weekly hours are least likely to hold.
export function holiday({ month, day, weekday }) {
  const nth = Math.ceil(day / 7), last = day > 24;
  const is = (m, d) => month === m && day === d;
  const monday = (m, n) => month === m && weekday === 0 && nth === n;
  if (is(1, 1)) return { name: "New Year's Day", major: true };
  if (month === 11 && weekday === 3 && nth === 4) return { name: "Thanksgiving", major: true };
  if (is(12, 25)) return { name: "Christmas Day", major: true };
  const name = monday(1, 3) ? "Martin Luther King Day" : monday(2, 3) ? "Presidents Day"
    : monday(4, 3) ? "Patriots' Day" : month === 5 && weekday === 0 && last ? "Memorial Day"
    : is(6, 19) ? "Juneteenth" : is(7, 4) ? "Independence Day" : monday(9, 1) ? "Labor Day"
    : monday(10, 2) ? "Indigenous Peoples Day" : is(11, 11) ? "Veterans Day" : null;
  return name && { name, major: false };
}

function parseDays(text) {
  const days = new Set();
  let ph = false;
  for (const item of text.split(",").map((s) => s.trim())) {
    if (item === "PH") { ph = true; continue; }
    const [a, b, extra] = item.split("-").map((s) => DAYS.indexOf(s.trim()));
    if (extra !== undefined || a < 0 || b < 0) return null;
    for (let i = a; ; i = (i + 1) % 7) {
      days.add(i);
      if (i === (b ?? a)) break;
    }
  }
  return { days, ph };
}

function parseRanges(text) {
  if (text === "off" || text === "closed") return [];
  const ranges = [];
  for (const span of text.split(",")) {
    const m = /^\s*(\d{1,2}):(\d\d)\s*-\s*(\d{1,2}):(\d\d)\s*$/.exec(span);
    if (!m || +m[2] > 59 || +m[4] > 59) return null;
    const start = +m[1] * 60 + +m[2];
    let end = +m[3] * 60 + +m[4];
    if (start >= 1440 || end > 2880) return null;
    if (end <= start) end += 1440;   // past midnight
    ranges.push([start, end]);
  }
  return ranges;
}

const DAY_LIST = "(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:\\s*[-,]\\s*(?:Mo|Tu|We|Th|Fr|Sa|Su|PH))*";
const DAY_RULE = new RegExp("^(?:(" + DAY_LIST + ")\\s*:?\\s+)?(.+)$");
const DATE_RULE = new RegExp("^(" + MONTHS.join("|") + ")\\s+(\\d{1,2})(?:-(\\d{1,2}))?:?\\s+(?:off|closed)$");
const NTH_RULE = new RegExp("^(" + MONTHS.join("|") + ")\\s+(Mo|Tu|We|Th|Fr|Sa|Su)\\[(-?[1-5])\\]:?\\s+(?:off|closed)$");
const parsed = new Map();

// Rules in order, or null when any part is outside the forms read here. An unread part could
// change the answer, so one is enough to give up on the whole value.
export function parseHours(spec) {
  if (typeof spec !== "string") return null;
  if (!parsed.has(spec)) parsed.set(spec, readRules(spec));
  return parsed.get(spec);
}

function readRules(spec) {
  const rules = [];
  for (const segment of spec.trim().split(";")) {
    // "Mo-Fr 09:00-17:00, Sa 10:00-14:00" adds a rule. A comma between days or times does not.
    const parts = segment.split(/(?<=\d\d:\d\d|\boff|\bclosed)\s*,\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)\b)/);
    for (const [index, raw] of parts.entries()) {
      const text = raw.trim();
      if (!text) continue;
      let m;
      if (text === "24/7") rules.push({ days: null, always: true, ranges: [[0, 1440]] });
      else if ((m = DATE_RULE.exec(text))) {
        rules.push({ date: { month: MONTHS.indexOf(m[1]) + 1, from: +m[2], to: +(m[3] || m[2]) }, ranges: [] });
      } else if ((m = NTH_RULE.exec(text))) {
        rules.push({ nth: { month: MONTHS.indexOf(m[1]) + 1, weekday: DAYS.indexOf(m[2]), n: +m[3] }, ranges: [] });
      } else {
        m = DAY_RULE.exec(text);
        const select = m && m[1] ? parseDays(m[1]) : { days: null, ph: false };
        const ranges = m && parseRanges(m[2].trim());
        if (!select || !ranges) return null;
        rules.push({ days: m[1] ? select.days : null, ph: select.ph, added: index > 0, ranges });
      }
    }
  }
  return rules.length ? rules : null;
}

function nthMatches({ month, weekday, n }, day) {
  if (day.month !== month || day.weekday !== weekday) return false;
  const length = new Date(Date.UTC(day.year, day.month, 0)).getUTCDate();
  return n > 0 ? Math.ceil(day.day / 7) === n : Math.ceil((length - day.day + 1) / 7) === -n;
}

// The opening ranges for one calendar day. explicit means the value says something about this
// holiday or date in particular.
function dayRanges(rules, day) {
  let ranges = [], explicit = false;
  for (const rule of rules) {
    if (rule.date || rule.nth || (rule.days && !rule.days.has(day.weekday))) continue;
    ranges = rule.added ? ranges.concat(rule.ranges) : rule.ranges;
  }
  if (holiday(day)) {
    for (const rule of rules) if (rule.ph) { ranges = rule.ranges; explicit = true; }
  }
  for (const rule of rules) {
    const hit = rule.date ? rule.date.month === day.month && day.day >= rule.date.from && day.day <= rule.date.to
      : rule.nth && nthMatches(rule.nth, day);
    if (hit) { ranges = []; explicit = true; }
  }
  return { ranges, explicit };
}

export function timeText(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  if (m === 0) return "midnight";
  if (m === 720) return "noon";
  const h = Math.floor(m / 60);
  return ((h + 11) % 12 + 1) + ":" + String(m % 60).padStart(2, "0") + (h < 12 ? " AM" : " PM");
}

export function evaluateHours(spec, date = new Date()) {
  if (!spec || !String(spec).trim()) return { state: "unknown", label: "Hours not listed" };
  const rules = parseHours(spec);
  if (!rules) return { state: "unknown", label: "Listed hours cannot be read here" };
  if (rules.length === 1 && rules[0].always) return { state: "open", label: "Open 24 hours" };

  const now = cambridgeTime(date), today = holiday(now), own = dayRanges(rules, now);
  if (today?.major && !own.explicit) return { state: "unknown", label: today.name + " hours not listed" };
  const note = !today ? "" : own.explicit ? " (holiday hours)" : " (holiday, check first)";

  // Minutes counted from today's midnight, from yesterday (for late closings) to a week ahead.
  const spans = [], unsure = [];
  for (let k = -1; k <= 8; k++) {
    const day = dayInfo(now.year, now.month, now.day + k), found = dayRanges(rules, day);
    if (k > 0 && holiday(day)?.major && !found.explicit) { unsure.push(k); continue; }
    for (const [a, b] of found.ranges) spans.push([a + k * 1440, b + k * 1440]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [a, b] of spans) {
    const last = merged[merged.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else merged.push([a, b]);
  }

  const current = merged.find(([a, b]) => a <= now.minutes && now.minutes < b);
  const dayName = (k) => DAY_NAMES[((now.weekday + k) % 7 + 7) % 7];
  if (current) {
    const end = current[1];
    if (end - now.minutes >= 6 * 1440) return { state: "open", label: "Open 24 hours" + note };
    const far = end - now.minutes > 1440 ? dayName(Math.floor((end - 1) / 1440)) + " " : "";
    return { state: "open", label: "Open until " + far + timeText(end) + note };
  }
  const next = merged.find(([a]) => a > now.minutes);
  const days = next ? Math.floor(next[0] / 1440) : 0;
  if (!next || unsure.some((k) => k <= days)) return { state: "closed", label: "Closed" + note };
  const when = days === 0 ? "" : days === 1 ? "tomorrow " : dayName(days) + " ";
  return { state: "closed", label: "Closed, opens " + when + timeText(next[0]) + note };
}

// One item per place, and one per truck and place it files a schedule for. Records without a
// point are not drawn.
export function mapItems(data) {
  const items = data.places.map((p) => ({ key: "p" + p.id, truck: false, name: p.name, at: p.point,
    lot: p.lot, row: p.row, address: p.address, spec: p.opening_hours, record: p }));
  for (const t of data.trucks) {
    const seen = new Map();
    for (const stop of t.stops) {
      if (!stop.point) continue;
      const at = stop.point.join(",");
      if (!seen.has(at)) {
        seen.set(at, { key: "t" + t.id + "@" + at, truck: true, name: t.name, at: stop.point, lot: null,
          row: null, address: stop.address, spec: null, days: [], record: t });
      }
      seen.get(at).days.push(...stop.days);
    }
    items.push(...seen.values());
  }
  return items;
}

export const stateOf = (item, date) => evaluateHours(item.spec, date);

// openOnly keeps only places whose listed hours say they are open at date. Unknown is left out.
export function filterItems(items, { openOnly = false, date = new Date() } = {}) {
  return openOnly ? items.filter((i) => stateOf(i, date).state === "open") : items;
}

const safeLink = (url) => /^https?:\/\/[^\s"'<>\\]+$/.test(url || "");

// Plain data for the evidence card. Every value is written with textContent.
export function cardFor(item, data, date = new Date()) {
  const r = item.record, hours = stateOf(item, date);
  const dataset = data.sources[item.truck ? "trucks" : "food"];
  const query = item.truck ? "id,mobile_food_truck_name,issue_date,status" : "id,dba,full_address,issue_date,status";
  const links = [["City permit record", "https://data.cambridgema.gov/resource/" + dataset.dataset + ".json?id=" +
    encodeURIComponent(r.id) + "&$select=" + query + "&$order=issue_date%20DESC"], ["City dataset", dataset.url]];
  const rows = [["Permit", (item.truck ? "Mobile food truck" : r.type) + ", ID " + r.id], ["Issued", r.issued]];
  const sections = [];
  if (item.truck) {
    if (r.sells) rows.push(["Sells", r.sells]);
    sections.push({ title: "Schedule filed with the City permit, unverified",
      lines: r.stops.map((s) => [s.days.join(", "), s.where, s.hours].filter(Boolean).join(" · ")) });
  } else {
    rows.unshift(["Address", r.address]);
    if (r.opening_hours) {
      const checked = r.osm?.hours_checked;
      sections.push({ title: "Listed hours, OpenStreetMap" + (checked ? ", checked " + checked : ""),
        lines: r.opening_hours.split(";").map((s) => s.trim()).filter(Boolean) });
    }
    if (r.filed) sections.push({ title: "Filed with the City permit, unverified", lines: r.filed.split("; ") });
    if (r.osm) links.push(["OpenStreetMap listing", "https://www.openstreetmap.org/" + r.osm.ref]);
    if (safeLink(r.website)) links.push(["Website", r.website]);
  }
  return {
    kicker: item.truck ? "Food truck" : "Food and shops",
    title: item.name,
    state: hours.state,
    label: hours.label,
    rows,
    sections,
    note: "A permit is the City's approval on its issue date. It does not show the business is open today.",
    links,
    footer: "Sources read " + data.checked + (r.osm ? ". OpenStreetMap data © OpenStreetMap contributors, ODbL." : "."),
  };
}

export function renderCard(box, card) {
  const add = (parent, tag, text, className) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    parent.append(el);
    return el;
  };
  add(box, "span", card.kicker, "storeKicker");
  add(box, "h2", card.title);
  add(box, "p", card.label, "storeBadge " + card.state);
  const list = add(box, "dl", null, "storeRows");
  for (const [k, v] of card.rows) {
    add(list, "dt", k);
    add(list, "dd", v);
  }
  for (const section of card.sections) {
    add(box, "h3", section.title);
    const lines = add(box, "ul");
    for (const line of section.lines) add(lines, "li", line);
  }
  add(box, "p", card.note, "storeNote");
  const links = add(box, "p", null, "storeLinks");
  for (const [text, href] of card.links) {
    const a = add(links, "a", text + " ↗");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }
  add(box, "small", card.footer);
}

// The card for the chosen item, with buttons for the others at the same marker or sign.
// preview is true when the time shown was chosen with ?at= rather than the clock.
export function showPlaces(box, items, data, { date = new Date(), preview = false, links = () => [] } = {}, index = 0) {
  box.replaceChildren();
  const item = items[index], card = cardFor(item, data, date);
  card.links.unshift(...links(item));
  if (preview) {
    const t = cambridgeTime(date);
    card.note = "Preview for " + DAY_NAMES[t.weekday] + " " + MONTHS[t.month - 1] + " " + t.day + ", " +
      timeText(t.minutes) + ", not the current time. " + card.note;
  }
  renderCard(box, card);
  if (items.length < 2) return;
  const title = document.createElement("h3");
  title.textContent = "Also here (" + (items.length - 1) + ")";
  const others = document.createElement("div");
  others.className = "storeOthers";
  items.forEach((other, i) => {
    if (i === index) return;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = other.name;
    button.onclick = () => showPlaces(box, items, data, { date, preview, links }, i);
    others.append(button);
  });
  box.append(title, others);
}

export async function loadStorefronts(path = "data/storefronts.json") {
  const response = await fetch(path);
  if (!response.ok) throw Error("Missing storefront data");
  const data = await response.json();
  if (data.layer !== "storefronts" || !Array.isArray(data.places) || !Array.isArray(data.trucks))
    throw Error("Unexpected storefront data");
  return data;
}

export const COLORS = { open: "#176e7b", closed: "#8a8f9e", unknown: "#e3a53c" };
const NAVY = "#263752", CREAM = "#fcf4e5";

// A small shop front with a scalloped awning, or a truck, centered on (0, 0), about 18 px wide.
export function drawMarker(g, color, truck) {
  g.lineJoin = "round";
  g.strokeStyle = NAVY;
  g.lineWidth = 1.3;
  g.fillStyle = CREAM;
  if (truck) {
    g.beginPath();
    g.roundRect(-10, -7, 13, 11, 2);
    g.fill();
    g.stroke();
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(3, -3, 7, 7, 2);
    g.fill();
    g.stroke();
    g.fillRect(-9, -3, 11, 3);
    g.fillStyle = NAVY;
    for (const wheel of [-6, 6]) {
      g.beginPath();
      g.arc(wheel, 5, 2.4, 0, Math.PI * 2);
      g.fill();
    }
    return;
  }
  g.fillRect(-7.5, -2, 15, 11);
  g.strokeRect(-7.5, -2, 15, 11);
  g.fillStyle = NAVY;
  g.fillRect(-2.5, 2, 5, 7);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-7.5, -9);
  g.lineTo(7.5, -9);
  g.lineTo(9, -3);
  for (let x = 6; x >= -6; x -= 6) g.quadraticCurveTo(x, 1.5, x - 3, -3);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = CREAM;
  g.fillRect(-4, -8.4, 2.4, 5);
  g.fillRect(1.8, -8.4, 2.4, 5);
}

// The parcel map's layer. Places at one point share a marker.
export async function storefrontLayer() {
  const data = await loadStorefronts();
  const items = mapItems(data);
  const state = { openOnly: false, date: null, selected: null };
  let cache = { key: "", groups: [] }, shown = [];
  const now = () => state.date || new Date();
  function groups() {
    const key = state.openOnly + ":" + (state.date ? state.date.getTime() : Math.floor(Date.now() / 60000));
    if (key === cache.key) return cache.groups;
    const date = now(), found = new Map();
    for (const item of filterItems(items, { openOnly: state.openOnly, date })) {
      const at = item.at.join(",");
      if (!found.has(at)) found.set(at, { at: item.at, items: [], state: "closed", truck: true });
      const group = found.get(at), s = stateOf(item, date).state;
      group.items.push(item);
      group.truck &&= item.truck;
      if (s === "open" || (s === "unknown" && group.state === "closed")) group.state = s;
    }
    cache = { key, groups: [...found.values()].sort((a, b) => b.at[1] - a.at[1]) };
    return cache.groups;
  }
  return {
    data, items, state, now,
    counts() {
      const date = now(), count = { total: items.length, open: 0, unknown: 0, closed: 0 };
      for (const item of items) count[stateOf(item, date).state]++;
      return count;
    },
    draw(ctx, W, H, x, y, z) {
      shown = [];
      for (const group of groups()) {
        const u = W / 2 + (group.at[0] - x) * z, v = H / 2 - (group.at[1] - y) * z;
        if (u < -20 || v < -20 || u > W + 20 || v > H + 20) continue;
        shown.push({ u, v, group });
        ctx.save();
        ctx.translate(u, v);
        if (z < 0.3) {
          ctx.beginPath();
          ctx.arc(0, 0, z < 0.08 ? 2.3 : 3.8, 0, Math.PI * 2);
          ctx.fillStyle = COLORS[group.state];
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = z < 0.08 ? CREAM : NAVY;
          ctx.stroke();
        } else {
          const size = z < 0.6 ? 0.75 : 1;
          ctx.scale(size, size);
          drawMarker(ctx, COLORS[group.state], group.truck);
          if (group.items.length > 1 && z >= 0.6) {
            ctx.fillStyle = NAVY;
            ctx.beginPath();
            ctx.arc(9, -9, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = CREAM;
            ctx.font = "700 9px system-ui";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(Math.min(group.items.length, 99)), 9, -8.6);
          }
        }
        ctx.restore();
        if (group.items.some((i) => i.key === state.selected)) {
          ctx.beginPath();
          ctx.arc(u, v, 15, 0, Math.PI * 2);
          ctx.lineWidth = 3;
          ctx.strokeStyle = "#ffb533";
          ctx.stroke();
        }
      }
    },
    // The places under a point on the canvas, or null.
    hit(a, b) {
      let best = null, distance = 13;
      for (const { u, v, group } of shown) {
        const d = Math.hypot(u - a, v - b);
        if (d <= distance) {
          best = group;
          distance = d;
        }
      }
      return best && [...best.items].sort((a, b) => a.name.localeCompare(b.name));
    },
  };
}
