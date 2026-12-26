const PHOTO = /^photos\/[a-z0-9]+(?:-[a-z0-9]+)*\.jpg$/;
const SNAPSHOT = /\b(cambridge-\d{4}-\d{2}-\d{2})\b/;
const ROW = /\brow\s+(\d+)\b/;
const PARCEL = /\b(?:primary\s+)?parcel\s+(F_\d+_\d+)\b/;
const PARCEL_ID = /\b(F_\d+_\d+)\b/;
const YEAR = /\b(1[6-9]\d{2}|20\d{2})\b/g;

export function parsePlace(place) {
  const text = String(place || "");
  const snapshot = SNAPSHOT.exec(text);
  const row = ROW.exec(text);
  const parcel = PARCEL.exec(text) || PARCEL_ID.exec(text);
  return {
    snapshot: snapshot ? snapshot[1] : null,
    row: row ? Number(row[1]) : null,
    parcel: parcel ? parcel[1] : null,
  };
}

export function placeLabel(place) {
  const text = String(place || "").trim();
  return text.replace(/\s*\([^)]*cambridge-\d{4}-\d{2}-\d{2}[^)]*\)\s*$/, "").trim() || text;
}

export function periodYears(period) {
  return [...String(period || "").matchAll(YEAR)].map(match => Number(match[1]));
}

export function periodKind(period) {
  const text = String(period || "");
  if (/undated/i.test(text) || !periodYears(text).length) return "undated";
  return "dated";
}

export function safeSource(source) {
  const value = String(source || "");
  if (PHOTO.test(value)) return value;
  if (!value || /\s/.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function walkHref(record) {
  const parcel = record?.parcel;
  const row = record?.row;
  if (!parcel || !row || !/^F_\d+_\d+$/.test(parcel) || !Number.isInteger(row) || row < 1) return null;
  return `../walk.html#${encodeURIComponent(parcel)}~row-${row}`;
}

export function verifyHref(record) {
  const row = record?.row;
  if (!Number.isInteger(row) || row < 1) return null;
  return `../verify/?q=%23${row}`;
}

export function fold(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/street\b/g, "st")
    .replace(/avenue\b/g, "ave")
    .replace(/road\b/g, "rd")
    .replace(/massachusetts\b/g, "mass")
    .replace(/\s+/g, " ")
    .trim();
}

export function haystack(record) {
  return [
    record.id, record.place, record.period, record.claim, record.source, record.credit,
    record.source_date, record.locator, record.checked, record.limits, record.license,
    record.snapshot, record.row, record.parcel, placeLabel(record.place),
  ].filter(value => value !== null && value !== undefined && value !== "").join(" ");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasToken(text, token) {
  if (/^\d+$/.test(token)) {
    for (let at = text.indexOf(token); at !== -1; at = text.indexOf(token, at + 1)) {
      if (/\d/.test(text.charAt(at - 1)) || /\d/.test(text.charAt(at + token.length))) continue;
      return true;
    }
    return false;
  }
  return new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(token)}(?:$|[^a-z0-9])`).test(text);
}

export function matchesQuery(record, query, {phraseOnly = false} = {}) {
  const needle = fold(query);
  if (!needle) return true;
  const text = fold(haystack(record));
  if (text.includes(needle) && (!/^\d+$/.test(needle) || hasToken(text, needle))) return true;
  if (phraseOnly) return false;
  return needle.split(" ").every(part => hasToken(text, part));
}

export function matchesFilters(record, filters = {}) {
  const period = filters.period || "all";
  const place = filters.place || "all";
  const source = filters.source || "all";
  const footprint = filters.footprint || "all";
  if (period === "undated" && periodKind(record.period) !== "undated") return false;
  if (period === "dated" && periodKind(record.period) !== "dated") return false;
  if (/^\d{4}$/.test(period) && !periodYears(record.period).includes(Number(period))) return false;
  if (place !== "all" && placeLabel(record.place) !== place) return false;
  if (source === "https" && record.source_kind !== "https") return false;
  if (source === "photo" && record.source_kind !== "photo") return false;
  if (source === "undated" && record.source_date !== "unknown") return false;
  if (source === "dated" && record.source_date === "unknown") return false;
  if (footprint === "yes" && !record.row) return false;
  if (footprint === "no" && record.row) return false;
  return true;
}

export function filterRecords(records, query, filters) {
  const phraseHits = records.filter(record => matchesQuery(record, query, {phraseOnly: true}) && matchesFilters(record, filters));
  if (fold(query) && phraseHits.length) return phraseHits;
  return records.filter(record => matchesQuery(record, query) && matchesFilters(record, filters));
}

export function readState(search, hash) {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const fromHash = String(hash || "").replace(/^#/, "");
  return {
    q: params.get("q") || "",
    period: params.get("period") || "all",
    place: params.get("place") || "all",
    source: params.get("source") || "all",
    footprint: params.get("footprint") || "all",
    id: params.get("id") || fromHash || "",
  };
}

export function writeState(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.period && state.period !== "all") params.set("period", state.period);
  if (state.place && state.place !== "all") params.set("place", state.place);
  if (state.source && state.source !== "all") params.set("source", state.source);
  if (state.footprint && state.footprint !== "all") params.set("footprint", state.footprint);
  if (state.id) params.set("id", state.id);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function make(doc, tag, text, attrs = {}) {
  const node = doc.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "className") node.className = value;
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  return node;
}

function addLink(doc, parent, label, href, extra = {}) {
  if (!href) return null;
  const link = make(doc, "a", label, {href, ...extra});
  parent.append(link);
  return link;
}

export function renderRecord(doc, record) {
  const article = make(doc, "article", null, {className: "record", id: "detail"});
  const heading = make(doc, "h2", placeLabel(record.place), {id: "detailTitle", tabindex: "-1"});
  article.append(heading);
  article.append(make(doc, "p", record.claim, {className: "claim"}));

  const facts = make(doc, "dl", null, {className: "facts"});
  const rows = [
    ["Place", record.place],
    ["Period", record.period],
  ];
  for (const [label, value] of rows) {
    facts.append(make(doc, "dt", label), make(doc, "dd", value));
  }
  const sourceTerm = make(doc, "dt", "Source");
  const sourceValue = make(doc, "dd");
  const href = safeSource(record.source);
  if (href) {
    const external = href.startsWith("https:");
    addLink(doc, sourceValue, record.source, href, external ? {rel: "noopener noreferrer", target: "_blank"} : {});
  } else {
    sourceValue.append(make(doc, "span", record.source));
    sourceValue.append(make(doc, "span", " This source link is not a public HTTPS URL or local photo.", {className: "warn"}));
  }
  facts.append(sourceTerm, sourceValue);
  const rest = [
    ["Credit", record.credit],
    ["Source date", record.source_date],
    ["Locator", record.locator],
    ["Checked", record.checked],
    ["Limits", record.limits],
  ];
  if (record.license) rest.splice(1, 0, ["License", record.license]);
  for (const [label, value] of rest) {
    facts.append(make(doc, "dt", label), make(doc, "dd", value));
  }
  article.append(facts);

  const links = make(doc, "p", null, {className: "links"});
  addLink(doc, links, "Open record JSON", record.file);
  const walk = walkHref(record);
  const verify = verifyHref(record);
  if (walk) addLink(doc, links, "Walk this footprint", walk);
  if (verify) addLink(doc, links, "Find this footprint", verify);
  article.append(links);
  return article;
}

export function renderListItem(doc, record, selected) {
  const item = make(doc, "li");
  const button = make(doc, "button", null, {
    type: "button",
    className: "hit",
    "data-id": record.id,
    "aria-current": selected ? "true" : "false",
  });
  button.append(make(doc, "strong", placeLabel(record.place)));
  button.append(make(doc, "span", record.period, {className: "meta"}));
  button.append(make(doc, "span", record.claim, {className: "snippet"}));
  item.append(button);
  return item;
}

function fillSelect(select, values, allLabel) {
  const current = select.value;
  select.replaceChildren();
  select.append(new Option(allLabel, "all"));
  for (const value of values) {
    const [id, label] = Array.isArray(value) ? value : [value, value];
    select.append(new Option(label, id));
  }
  if ([...select.options].some(option => option.value === current)) select.value = current;
}

function unique(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, "en"));
}

function start() {
  const $ = id => document.getElementById(id);
  const status = $("count");
  const problem = $("problem");
  const list = $("results");
  const detail = $("detailPane");
  let records = [];
  let visible = [];
  let selectedId = "";

  function currentState() {
    return {
      q: $("q").value.trim(),
      period: $("period").value,
      place: $("place").value,
      source: $("source").value,
      footprint: $("footprint").value,
      id: selectedId,
    };
  }

  function applyState(state) {
    $("q").value = state.q;
    if ([...$("period").options].some(option => option.value === state.period)) $("period").value = state.period;
    if ([...$("place").options].some(option => option.value === state.place)) $("place").value = state.place;
    if ([...$("source").options].some(option => option.value === state.source)) $("source").value = state.source;
    if ([...$("footprint").options].some(option => option.value === state.footprint)) $("footprint").value = state.footprint;
    selectedId = state.id;
  }

  function persist() {
    const next = writeState(currentState());
    const url = `${location.pathname}${next}`;
    if (`${location.pathname}${location.search}` !== url) history.replaceState(null, "", url);
  }

  function paintDetail(record, focus) {
    detail.replaceChildren();
    if (!record) {
      detail.append(make(document, "h2", "Record details", {id: "detailTitle"}));
      detail.append(make(document, "p", visible.length ? "Choose a record to read the claim, source and limits." : "No matching records. Try a street, year or source, or clear the filters.", {className: "empty"}));
      return;
    }
    const article = renderRecord(document, record);
    detail.append(article);
    if (focus) {
      $("detailTitle")?.focus();
      if (window.matchMedia("(max-width: 780px)").matches) detail.scrollIntoView({block: "start"});
    }
  }

  function paint(focusDetail) {
    const state = currentState();
    visible = filterRecords(records, state.q, state);
    if (selectedId && !visible.some(record => record.id === selectedId)) {
      const chosen = records.find(record => record.id === selectedId);
      if (!chosen) selectedId = "";
    }
    status.textContent = visible.length
      ? `${visible.length.toLocaleString("en-US")} of ${records.length.toLocaleString("en-US")} records`
      : `No matching records. ${records.length.toLocaleString("en-US")} records are in the library.`;
    list.replaceChildren();
    for (const record of visible) list.append(renderListItem(document, record, record.id === selectedId));
    const selected = records.find(record => record.id === selectedId) || null;
    paintDetail(selected, focusDetail);
    persist();
  }

  function choose(id, focusDetail) {
    selectedId = id;
    paint(focusDetail);
  }

  async function load() {
    const response = await fetch("manifest.json");
    if (!response.ok) throw new Error("Manifest missing");
    const data = await response.json();
    if (!data || !Array.isArray(data.records) || !data.records.length) throw new Error("Manifest empty");
    records = data.records.map(record => ({...parsePlace(record.place), ...record}));
    fillSelect($("place"), unique(records.map(record => placeLabel(record.place))), "All places");
    fillSelect($("period"), [
      ["dated", "Dated periods"],
      ["undated", "Undated periods"],
      ...unique(records.flatMap(record => periodYears(record.period).map(String))).map(year => [year, year]),
    ], "All periods");
    applyState(readState(location.search, location.hash));
    $("q").disabled = false;
    for (const id of ["period", "place", "source", "footprint", "reset"]) $(id).disabled = false;
    paint(false);
  }

  $("search").addEventListener("submit", event => {
    event.preventDefault();
    paint(false);
  });
  $("q").addEventListener("input", () => paint(false));
  for (const id of ["period", "place", "source", "footprint"]) {
    $(id).addEventListener("change", () => paint(false));
  }
  $("reset").addEventListener("click", () => {
    $("q").value = "";
    $("period").value = "all";
    $("place").value = "all";
    $("source").value = "all";
    $("footprint").value = "all";
    selectedId = "";
    paint(false);
    $("q").focus();
  });
  list.addEventListener("click", event => {
    const button = event.target.closest("button[data-id]");
    if (button) choose(button.dataset.id, true);
  });
  list.addEventListener("keydown", event => {
    const buttons = [...list.querySelectorAll("button[data-id]")];
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = event.key === "ArrowDown" ? Math.min(buttons.length - 1, index + 1) : Math.max(0, index - 1);
      buttons[next].focus();
    }
    if (event.key === "Home") { event.preventDefault(); buttons[0]?.focus(); }
    if (event.key === "End") { event.preventDefault(); buttons[buttons.length - 1]?.focus(); }
  });
  window.addEventListener("popstate", () => {
    applyState(readState(location.search, location.hash));
    paint(false);
  });

  load().catch(error => {
    problem.hidden = false;
    status.textContent = "Couldn’t load the evidence library.";
    console.error(error);
  });
}

if (typeof document !== "undefined" && document.getElementById("library")) start();
