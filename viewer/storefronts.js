// Local places from data/storefronts.json: opening hours, category icons, map markers and the card
// shared by the parcel map and the street view. No dependencies and no live requests.
//
// Hours come only from a matched OpenStreetMap opening_hours value. Without one, or with a form
// this reader does not understand, the state is "unknown". Hours are never guessed, and the free
// text filed on a permit is shown as written but never turned into open or closed.

const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FULL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ZONE = "America/New_York";

// One muted ink per category and one line glyph on a 24 by 24 grid, drawn the same way on the map,
// the street signs and the card.
export const CATEGORIES = {
  cafe: { name: "Cafes & bakeries", group: "food", color: "#80503b",
    glyph: "M5 9.5h11.5v5a4.5 4.5 0 0 1-4.5 4.5H9.5A4.5 4.5 0 0 1 5 14.5z M16.5 11h1a2.4 2.4 0 0 1 0 4.8h-1.2 M8.7 4v2.5 M12.7 4v2.5" },
  food: { name: "Restaurants & bars", group: "food", color: "#b05c3c",
    glyph: "M8 4v16 M5 4v4a3 3 0 0 0 6 0V4 M16.5 20V4c-2.3 1.3-3.2 4.3-3.2 7.8V14h3.2" },
  truck: { name: "Food trucks", group: "food", color: "#a77a2c",
    glyph: "M5.3 17H3V6.5h11.5V17H9.7 M14.5 10h3.3l3.2 3.3V17h-1.8 M6 10h5.5 M5.3 17.3a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0 M14.8 17.3a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0" },
  grocery: { name: "Markets & groceries", group: "shops", color: "#667f5c",
    glyph: "M3.5 10h17l-1.9 9.5H5.4z M8 10l3-5.5 M16 10l-3-5.5 M9.7 13.5V16 M14.3 13.5V16" },
  shop: { name: "Shops & clothing", group: "shops", color: "#5b6890",
    glyph: "M5.5 8.5h13l1 11.5h-15z M8.8 11.5V7.2a3.2 3.2 0 0 1 6.4 0v4.3" },
  books: { name: "Bookstores", group: "shops", color: "#4c5a72",
    glyph: "M12 7C10 5.5 7.3 5 3.5 5v13c3.8 0 6.5.5 8.5 2c2-1.5 4.7-2 8.5-2V5C16.7 5 14 5.5 12 7z M12 7v13" },
  arts: { name: "Arts & cinemas", group: "arts", color: "#8a5f74",
    glyph: "M3.5 6.5h17v3.3a2.2 2.2 0 0 0 0 4.4v3.3h-17v-3.3a2.2 2.2 0 0 0 0-4.4z M14.5 9.5v5" },
};
export const GROUPS = { all: "All", food: "Food & drink", shops: "Shops" };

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
  // Date.UTC normalizes invalid fields, and the spring clock change skips an hour.
  // Only accept a preview if it maps back to the exact local minute requested.
  const date = new Date(at), t = cambridgeTime(date);
  return +m[5] < 60 && t.year === +m[1] && t.month === +m[2] && t.day === +m[3] &&
    t.minutes === +m[4] * 60 + +m[5] ? date : null;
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

// The usual ranges for a weekday, leaving out holiday and date rules.
function weekdayRanges(rules, weekday) {
  let ranges = [];
  for (const rule of rules) {
    if (rule.date || rule.nth || (rule.days && !rule.days.has(weekday))) continue;
    ranges = rule.added ? ranges.concat(rule.ranges) : rule.ranges;
  }
  return ranges;
}

// The opening ranges for one calendar day. explicit means the value says something about this
// holiday or date in particular.
function dayRanges(rules, day) {
  let ranges = [], explicit = false;
  ranges = weekdayRanges(rules, day.weekday);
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

function rangesText(ranges) {
  if (!ranges.length) return "Closed";
  return ranges.map(([a, b]) => b - a >= 1440 ? "Open 24 hours" : timeText(a) + " to " + timeText(b)).join(", ");
}

// { title, text } for the day of date, or null without readable hours. On a major holiday with no
// rule of its own the usual hours are named as usual, not as today's.
export function todayHours(spec, date = new Date()) {
  const rules = spec ? parseHours(spec) : null;
  if (!rules) return null;
  const now = cambridgeTime(date), day = holiday(now), own = dayRanges(rules, now);
  if (rules.length > 1 || !rules[0].always) {
    if (day?.major && !own.explicit) return { title: "Usual " + FULL_DAYS[now.weekday], text: rangesText(own.ranges) };
  }
  return { title: "Today", text: rangesText(own.ranges) };
}

// Monday to Sunday as [day, hours], or null without readable hours.
export function weekHours(spec) {
  const rules = spec ? parseHours(spec) : null;
  return rules && FULL_DAYS.map((name, i) => [name, rangesText(weekdayRanges(rules, i))]);
}

// label is the one status line. note is present only on a holiday.
export function evaluateHours(spec, date = new Date()) {
  if (!spec || !String(spec).trim()) return { state: "unknown", label: "Hours not listed" };
  const rules = parseHours(spec);
  if (!rules) return { state: "unknown", label: "See listed hours" };
  if (rules.length === 1 && rules[0].always) return { state: "open", label: "Open 24 hours" };

  const now = cambridgeTime(date), today = holiday(now), own = dayRanges(rules, now);
  if (today?.major && !own.explicit) return { state: "unknown", label: today.name + " hours not listed" };
  const found = (state, label) => !today ? { state, label }
    : { state, label, note: own.explicit ? "Holiday hours" : today.name + ", check first" };

  // Minutes counted from today's midnight, from yesterday (for late closings) to a week ahead.
  const spans = [], unsure = [];
  let uncertainNight;
  for (let k = -1; k <= 8; k++) {
    const day = dayInfo(now.year, now.month, now.day + k), listed = dayRanges(rules, day);
    const special = holiday(day);
    if (special?.major && !listed.explicit) {
      // A normal Friday closing at 2 AM does not establish Saturday's status after Christmas.
      if (k === -1 && !own.explicit && listed.ranges.some(([, b]) => b > 1440 + now.minutes))
        uncertainNight = special.name;
      if (k > 0) unsure.push(k);
      continue;
    }
    // An explicit closure replaces any overnight hours spilling into that date.
    if (listed.explicit && !listed.ranges.length)
      for (const span of spans) span[1] = Math.min(span[1], k * 1440);
    for (const [a, b] of listed.ranges) spans.push([a + k * 1440, b + k * 1440]);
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
    if (unsure.some(k => k * 1440 < end)) return found("open", "Open now, holiday closing time unknown");
    if (end - now.minutes >= 6 * 1440) return found("open", "Open 24 hours");
    const far = end - now.minutes > 1440 ? dayName(Math.floor((end - 1) / 1440)) + " " : "";
    return found("open", "Open until " + far + timeText(end));
  }
  if (uncertainNight) return { state: "unknown", label: uncertainNight + " overnight hours not listed" };
  const next = merged.find(([a]) => a > now.minutes);
  const days = next ? Math.floor(next[0] / 1440) : 0;
  if (!next || unsure.some((k) => k <= days)) return found("closed", "Closed");
  const when = days === 0 ? "" : days === 1 ? "tomorrow " : dayName(days) + " ";
  return found("closed", "Opens " + when + timeText(next[0]));
}

// One item per permit holder and listing, and one per truck and place it files a schedule for.
// Records without a point are not drawn.
export function mapItems(data) {
  const item = (key, source, r) => ({ key, source, truck: false, category: r.category, label: r.label, name: r.name,
    at: r.point, lot: r.lot, row: r.row, address: r.address, spec: r.opening_hours, record: r });
  const items = [...data.places.map((p) => item("p" + p.id, "food", p)),
    ...(data.listings || []).map((p) => item("o" + p.id, "osm", p))];
  for (const t of data.trucks) {
    const seen = new Map();
    for (const stop of t.stops) {
      if (!stop.point) continue;
      const at = stop.point.join(",");
      if (!seen.has(at)) {
        seen.set(at, { key: "t" + t.id + "@" + at, source: "trucks", truck: true, category: "truck",
          label: "Food truck", name: t.name, at: stop.point, lot: null, row: null, address: stop.address,
          spec: null, days: [], record: t });
      }
      seen.get(at).days.push(...stop.days);
    }
    items.push(...seen.values());
  }
  return items;
}

// ["Mon", "Tue", "Wed", "Fri"] reads "Mon to Wed, Fri".
export function dayList(days) {
  const runs = [];
  for (const i of [...new Set(days.map((d) => DAY_NAMES.indexOf(d)))].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1];
    if (last && last[1] === i - 1) last[1] = i;
    else runs.push([i, i]);
  }
  return runs.map(([a, b]) => DAY_NAMES[a] + (b === a ? "" : (b === a + 1 ? ", " : " to ") + DAY_NAMES[b])).join(", ");
}

// A truck has no listed hours, only the days its permit filed for a spot.
export const stateOf = (item, date) => item.truck
  ? { state: "unknown", label: "Permit lists " + dayList(item.days) } : evaluateHours(item.spec, date);

// group is a key of GROUPS. openOnly keeps only places whose listed hours say they are open at
// date. Unknown is left out.
export function filterItems(items, { group = "all", openOnly = false, date = new Date() } = {}) {
  return items.filter((i) => (group === "all" || CATEGORIES[i.category].group === group) &&
    (!openOnly || stateOf(i, date).state === "open"));
}

const safeLink = (url) => /^https?:\/\/[^\s"'<>\\]+$/.test(url || "");

// Plain data for the card. The top holds what a passerby needs. more holds the full week and
// every source, in a drawer that starts closed. Every value is written with textContent.
export function cardFor(item, data, date = new Date()) {
  const r = item.record, status = stateOf(item, date), listing = item.source === "osm";
  const osm = listing ? { ref: r.id, hours_checked: r.checked } : r.osm;
  const week = weekHours(item.spec), rows = [], sections = [], links = [];
  const today = todayHours(item.spec, date);
  if (item.spec) {
    const rules = parseHours(item.spec);
    // Unreadable values and dated exceptions are kept exactly as listed.
    if (!rules || rules.some((x) => x.date || x.nth || x.ph))
      sections.push({ title: week ? "Holidays and exceptions, as listed" : "Hours, as listed",
        lines: item.spec.split(";").map((s) => s.trim())
          .filter((s) => s && (!week || /PH|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/.test(s))) });
    rows.push(["Hours from", "OpenStreetMap" + (osm?.hours_checked ? ", checked " + osm.hours_checked : "")]);
  }
  if (item.truck) {
    sections.push({ title: "Schedule filed with the permit, unverified",
      lines: r.stops.map((s) => [dayList(s.days), s.where, s.hours].filter(Boolean).join(" · ")) });
    if (r.sells) rows.push(["Sells", r.sells]);
  } else if (r.filed) sections.push({ title: "Filed with the permit, unverified", lines: r.filed.split("; ") });
  if (listing) rows.push(["Listed as", r.label + " (" + r.kind + ")"]);
  else {
    const dataset = data.sources[item.source];
    const query = item.truck ? "id,mobile_food_truck_name,issue_date,status" : "id,dba,full_address,issue_date,status";
    rows.push(["City permit", (item.truck ? "Mobile food truck" : r.type) + ", ID " + r.id], ["Issued", r.issued]);
    links.push(["City permit record", "https://data.cambridgema.gov/resource/" + dataset.dataset + ".json?id=" +
      encodeURIComponent(r.id) + "&$select=" + query + "&$order=issue_date%20DESC"], ["City dataset", dataset.url]);
  }
  if (osm) links.push(["OpenStreetMap listing", "https://www.openstreetmap.org/" + osm.ref]);
  return {
    category: item.category, kicker: item.label, title: item.name, state: status.state, label: status.label,
    today, note: status.note || null, address: item.address,
    pills: safeLink(r.website) ? [["Website", r.website]] : [],
    more: {
      title: listing ? "Hours & source" : item.truck ? "Schedule & City record" : "Hours & City record",
      week, weekday: cambridgeTime(date).weekday, sections, rows, links,
      note: listing ? "This place comes from OpenStreetMap volunteers. No City record here confirms it."
        : "A permit is the City's approval on its issue date. It does not show the business is open today.",
      footer: "Sources read " + data.checked + (osm ? ". OpenStreetMap data © OpenStreetMap contributors, ODbL." : ". City data, PDDL."),
    },
  };
}

function put(parent, tag, text, className) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (className) el.className = className;
  parent.append(el);
  return el;
}

// The category disc as SVG, for the card and the map key.
export function icon(category, size = 26) {
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
  const disc = document.createElementNS(ns, "circle"), path = document.createElementNS(ns, "path");
  const set = (el, values) => { for (const [k, v] of Object.entries(values)) el.setAttribute(k, v); };
  set(svg, { viewBox: "0 0 40 40", width: size, height: size, "aria-hidden": "true", class: "storeIcon" });
  set(disc, { cx: 20, cy: 20, r: 20, fill: CATEGORIES[category].color });
  set(path, { d: CATEGORIES[category].glyph, transform: "translate(8 8)", fill: "none", stroke: CREAM,
    "stroke-width": 1.9, "stroke-linecap": "round", "stroke-linejoin": "round" });
  svg.append(disc, path);
  return svg;
}

function pill(parent, [text, href]) {
  const a = put(parent, "a", text);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
}

// Keep the selected place, open details and keyboard focus while the clock changes.
const livePlaces = new WeakMap();
function drawHours(box, card) {
  box.replaceChildren();
  put(box, "p", card.label, "storeStatus " + card.state);
  if (card.today) {
    const line = put(box, "p", null, "storeToday");
    put(line, "b", card.today.title);
    line.append(" · " + card.today.text);
  }
  for (const text of [card.note, card.preview]) if (text) put(box, "p", text, "storeQuiet");
}

export function refreshPlaces(box, date) {
  const clock = box.querySelector(".storeClock"), item = livePlaces.get(clock);
  if (!item) return;
  drawHours(clock, { ...stateOf(item, date), today: todayHours(item.spec, date) });
  const weekday = cambridgeTime(date).weekday;
  box.querySelectorAll(".storeWeek > *").forEach((node, i) =>
    node.classList.toggle("today", Math.floor(i / 2) === weekday));
}

// Both viewers read preview time from the query, before their different location hashes.
export function placeLinks(item, toWalk, at) {
  if (!item.lot) return [];
  const preview = fromCambridge(at) ? "at=" + encodeURIComponent(at) : "";
  const lot = encodeURIComponent(item.lot);
  return toWalk
    ? [["Street view", "walk.html?shops=1" + (preview ? "&" + preview : "") + "#" + lot + (item.row ? "~row-" + item.row : "")]]
    : [["Parcel map", "baseline.html" + (preview ? "?" + preview : "") + "#shops=1&lot=" + lot]];
}

export function renderCard(box, card) {
  const head = put(box, "p", null, "storeKind");
  head.append(icon(card.category));
  put(head, "span", card.kicker);
  put(box, "h2", card.title);
  drawHours(put(box, "div", null, "storeClock"), card);
  if (card.address) put(box, "p", card.address, "storeAddress");
  const pills = put(box, "div", null, "storePills");
  for (const link of card.pills) pill(pills, link);
  const others = put(box, "div", null, "storeOthers"), more = put(box, "details", null, "storeMore"), m = card.more;
  put(more, "summary", m.title);
  if (m.week) {
    const list = put(more, "dl", null, "storeWeek");
    m.week.forEach(([day, text], i) => {
      const today = i === m.weekday ? "today" : "";
      put(list, "dt", day, today);
      put(list, "dd", text, today);
    });
  }
  for (const section of m.sections) {
    put(more, "h3", section.title);
    const lines = put(more, "ul");
    for (const line of section.lines) put(lines, "li", line);
  }
  put(more, "h3", "Sources");
  const list = put(more, "dl", null, "storeRows");
  for (const [k, v] of m.rows) {
    put(list, "dt", k);
    put(list, "dd", v);
  }
  const links = put(more, "p", null, "storeLinks");
  for (const link of m.links) pill(links, link);
  put(more, "p", m.note, "storeQuiet");
  put(more, "small", m.footer);
  return others;
}

// The card for the chosen item, with buttons for the others at the same marker or sign.
// preview is true when the time shown was chosen with ?at= rather than the clock.
export function showPlaces(box, items, data, { date = new Date(), preview = false, links = () => [] } = {}, index = 0) {
  box.replaceChildren();
  const item = items[index], card = cardFor(item, data, date);
  card.pills.push(...links(item));
  if (preview) {
    const t = cambridgeTime(date), day = DAY_NAMES[t.weekday] + " " + MONTHS[t.month - 1] + " " + t.day;
    if (card.today?.title === "Today") card.today.title = "Preview " + day;
    else card.preview = "Preview for " + day + ", " + timeText(t.minutes);
  }
  let others = renderCard(box, card);
  if (!preview) livePlaces.set(box.querySelector(".storeClock"), item);
  if (items.length < 2) return;
  // A few neighbors show at once. A food hall's worth waits behind one line.
  if (items.length > 5) {
    const all = document.createElement("details");
    all.className = "storeMore";
    put(all, "summary", (items.length - 1) + " more places here");
    others.replaceWith(all);
    others = put(all, "div", null, "storeOthers");
  } else put(others, "span", "Also here", "storeQuiet");
  items.forEach((other, i) => {
    if (i === index) return;
    const button = put(others, "button");
    button.type = "button";
    button.append(icon(other.category, 20));
    put(button, "span", other.name);
    button.onclick = () => {
      showPlaces(box, items, data, { date: preview ? date : new Date(), preview, links }, i);
      box.querySelector("h2")?.scrollIntoView({ block: "nearest" });
    };
  });
}

export async function loadStorefronts(path = "data/storefronts.json") {
  const response = await fetch(path);
  if (!response.ok) throw Error("Missing storefront data");
  const data = await response.json();
  if (data.layer !== "storefronts" || !Array.isArray(data.places) || !Array.isArray(data.trucks))
    throw Error("Unexpected storefront data");
  return data;
}

export const COLORS = { open: "#176e7b", closed: "#8a8f9e", unknown: "#c9b48c" };
const NAVY = "#263752", CREAM = "#fcf4e5";
const paths = new Map();

// A category disc centered on (0, 0). Closed places are drawn hollow. Open ones get a teal dot.
export function drawIcon(g, category, r, state = "unknown") {
  const { color, glyph } = CATEGORIES[category], closed = state === "closed";
  if (!paths.has(category)) paths.set(category, new Path2D(glyph));
  g.save();
  g.beginPath();
  g.arc(0, 0, r + r * 0.14, 0, Math.PI * 2);
  g.fillStyle = CREAM;
  g.fill();
  g.beginPath();
  g.arc(0, 0, closed ? r - r * 0.06 : r, 0, Math.PI * 2);
  g.fillStyle = closed ? CREAM : color;
  g.fill();
  if (closed) {
    g.lineWidth = r * 0.13;
    g.strokeStyle = color;
    g.stroke();
  }
  g.save();
  g.scale(r / 20, r / 20);
  g.translate(-12, -12);
  g.lineWidth = 2;
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = closed ? color : CREAM;
  g.stroke(paths.get(category));
  g.restore();
  if (state === "open") {
    g.beginPath();
    g.arc(r * 0.72, r * 0.72, r * 0.36, 0, Math.PI * 2);
    g.fillStyle = COLORS.open;
    g.fill();
    g.lineWidth = r * 0.14;
    g.strokeStyle = CREAM;
    g.stroke();
  }
  g.restore();
}

// Which groups get a full icon when icons would overlap: the first of any crowd, in order. The rest
// are drawn as dots until the map is closer. reach is the least distance between icons, in feet.
export function spread(groups, reach) {
  const cells = new Map(), full = new Set();
  for (const group of groups) {
    const [x, y] = group.at, i = Math.floor(x / reach), j = Math.floor(y / reach);
    let clear = true;
    for (let a = i - 1; a <= i + 1 && clear; a++) for (let b = j - 1; b <= j + 1 && clear; b++)
      clear = !(cells.get(a + "," + b) || []).some((p) => Math.hypot(p[0] - x, p[1] - y) < reach);
    if (!clear) continue;
    full.add(group);
    const key = i + "," + j;
    if (cells.has(key)) cells.get(key).push(group.at);
    else cells.set(key, [group.at]);
  }
  return full;
}

// The parcel map's layer. Places at one point share a marker.
export async function storefrontLayer() {
  const data = await loadStorefronts();
  const items = mapItems(data);
  const state = { group: "all", openOnly: false, date: null, selected: null };
  let cache = { key: "", groups: [] }, shown = [];
  const now = () => state.date || new Date();
  const rank = { open: 0, unknown: 1, closed: 2 };
  function groups() {
    const key = [state.group, state.openOnly, state.date ? state.date.getTime() : Math.floor(Date.now() / 60000)].join(":");
    if (key === cache.key) return cache.groups;
    const date = now(), found = new Map();
    for (const item of filterItems(items, { group: state.group, openOnly: state.openOnly, date })) {
      const at = item.at.join(",");
      if (!found.has(at)) found.set(at, { at: item.at, items: [], state: "closed", category: null });
      const group = found.get(at), s = stateOf(item, date).state;
      group.items.push(item);
      if (!group.category || rank[s] < rank[group.state]) {
        group.state = s;
        group.category = item.category;
      }
    }
    cache = { key, groups: [...found.values()].sort((a, b) => rank[a.state] - rank[b.state] ||
      b.items.length - a.items.length || b.at[1] - a.at[1] || a.at[0] - b.at[0]) };
    return cache.groups;
  }
  return {
    data, items, state, now,
    counts() {
      const date = now(), count = { total: 0, open: 0, unknown: 0, closed: 0, category: {} };
      for (const item of filterItems(items, { group: state.group })) {
        count.total++;
        count[stateOf(item, date).state]++;
      }
      for (const item of items) count.category[item.category] = (count.category[item.category] || 0) + 1;
      return count;
    },
    draw(ctx, W, H, x, y, z) {
      shown = [];
      const all = groups(), r = z < 0.6 ? 9 : 11.5;
      const chosen = (group) => group.items.some((i) => i.key === state.selected);
      const full = z < 0.3 ? new Set() : spread([...all].sort((a, b) => chosen(b) - chosen(a)), (r * 1.9) / z);
      for (const group of all) {
        const u = W / 2 + (group.at[0] - x) * z, v = H / 2 - (group.at[1] - y) * z;
        if (u < -20 || v < -20 || u > W + 20 || v > H + 20) continue;
        shown.push({ u, v, group, full: full.has(group) });
      }
      // Dots first, then icons with the most useful on top.
      shown.sort((a, b) => a.full - b.full);
      for (const { u, v, group, full: large } of shown) {
        ctx.save();
        ctx.translate(u, v);
        if (chosen(group)) {
          ctx.beginPath();
          ctx.arc(0, 0, (large ? r : 4) + 5, 0, Math.PI * 2);
          ctx.fillStyle = "#ffb533";
          ctx.fill();
        }
        if (large) {
          drawIcon(ctx, group.category, r, group.state);
          if (group.items.length > 1 && z >= 0.6) {
            ctx.beginPath();
            ctx.arc(r * 0.8, -r * 0.8, 7, 0, Math.PI * 2);
            ctx.fillStyle = NAVY;
            ctx.fill();
            ctx.fillStyle = CREAM;
            ctx.font = "700 9px Instrument, system-ui";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(Math.min(group.items.length, 99)), r * 0.8, -r * 0.8 + 0.5);
          }
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, z < 0.08 ? 2.2 : 3.6, 0, Math.PI * 2);
          ctx.fillStyle = CATEGORIES[group.category].color;
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = CREAM;
          ctx.stroke();
        }
        ctx.restore();
      }
    },
    // The places under a point on the canvas, or null.
    hit(a, b) {
      let best = null, distance = 14;
      for (const { u, v, group } of shown) {
        const d = Math.hypot(u - a, v - b);
        if (d <= distance) {
          best = group;
          distance = d;
        }
      }
      // The place whose icon is showing comes first.
      return best && [...best.items].sort((a, b) => rank[stateOf(a, now()).state] - rank[stateOf(b, now()).state] ||
        (b.category === best.category) - (a.category === best.category) || a.name.localeCompare(b.name));
    },
  };
}
