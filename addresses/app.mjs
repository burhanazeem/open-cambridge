import {apply, readState, streetsOf, writeState} from "./query.mjs";

const $ = (id) => document.getElementById(id);

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(href, text) {
  const node = el("a", text);
  node.href = href;
  return node;
}

function sourceCell(label, address, number) {
  const cell = el("td");
  cell.append(el("span", label, "source"), el("strong", String(number)), el("span", address, "address"));
  return cell;
}

function evidenceList(records) {
  if (!records.length) return null;
  const list = el("ul", null, "evidence");
  for (const record of records) {
    const item = el("li");
    const name = record.file.replace(/\.json$/, "").replace(/-/g, " ");
    const evidenceLink = link(`../evidence/records/${record.file}`, name);
    evidenceLink.title = record.place;
    item.append(evidenceLink);
    list.append(item);
  }
  return list;
}

function rowNode(row) {
  const tr = el("tr");
  tr.append(
    sourceCell("Master Addresses", row.master_address, row.master_number),
    sourceCell("FY2027 parcel label", row.parcel_address, row.parcel_number),
  );
  const street = el("td", row.street);
  street.className = "street";
  const lot = el("td", row.map_lot);
  lot.className = "lot";
  const diff = el("td", String(row.difference));
  diff.className = "num";
  const go = el("td");
  go.className = "links";
  go.append(
    link(`../Cambridge.html#${row.loc_id}`, "Map"),
    link(`../verify/?q=${encodeURIComponent(row.map_lot)}`, "Buildings"),
  );
  const evidence = evidenceList(row.evidence || []);
  if (evidence) go.append(evidence);
  tr.append(street, lot, diff, go);
  return tr;
}

function fillStreets(rows, selected) {
  const select = $("street");
  const current = selected || "";
  select.replaceChildren(new Option("All streets", ""));
  for (const street of streetsOf(rows)) {
    select.append(new Option(street, street));
  }
  select.value = [...select.options].some((option) => option.value === current) ? current : "";
}

function formState() {
  return {
    q: $("q").value.trim(),
    street: $("street").value,
    sort: $("sort").value || "street",
  };
}

function applyUrl(data) {
  const state = readState(location.search);
  $("q").value = state.q;
  $("sort").value = state.sort;
  fillStreets(data.rows, state.street);
}

function paint(data) {
  const state = formState();
  const rows = apply(data.rows, state);
  $("count").textContent = rows.length
    ? `${rows.length.toLocaleString("en-US")} of ${data.counts.lots.toLocaleString("en-US")} lots`
    : "No matching lots. Try the other house number, a street, or a map-lot.";
  const body = $("rows");
  body.replaceChildren();
  for (const row of rows) body.append(rowNode(row));
  $("table").hidden = rows.length === 0;
  const next = writeState(state);
  const url = `${location.pathname}${next}`;
  if (`${location.pathname}${location.search}` !== url) history.replaceState(null, "", url);
}

function bind(data) {
  const update = () => paint(data);
  $("q").addEventListener("input", update);
  $("street").addEventListener("change", update);
  $("sort").addEventListener("change", update);
  $("reset").addEventListener("click", () => {
    $("q").value = "";
    $("street").value = "";
    $("sort").value = "street";
    update();
    $("q").focus();
  });
  window.addEventListener("popstate", () => {
    applyUrl(data);
    paint(data);
  });
}

async function start() {
  $("count").textContent = "Loading address comparisons…";
  try {
    const response = await fetch("discrepancies.json");
    if (!response.ok) throw new Error("missing");
    const data = await response.json();
    if (!data || !Array.isArray(data.rows)) throw new Error("shape");
    $("totals").textContent = `${data.counts.lots.toLocaleString("en-US")} lots on ${data.counts.streets.toLocaleString("en-US")} streets`;
    fillStreets(data.rows, "");
    applyUrl(data);
    bind(data);
    paint(data);
  } catch {
    $("problem").hidden = false;
    $("count").textContent = "The comparison file could not be loaded.";
    $("controls").hidden = true;
    $("table").hidden = true;
  }
}

start();
