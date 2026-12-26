// Search, filter, sort and URL state for the Address Check Explorer.
// House numbers match whole, so 20 does not find 120.

export const SORTS = ["street", "difference", "difference-asc"];

export function fold(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/street\b/g, "st")
    .replace(/avenue\b/g, "ave")
    .replace(/road\b/g, "rd")
    .replace(/massachusetts\b/g, "mass")
    .replace(/\s+/g, " ")
    .trim();
}

export function readState(search) {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const sort = params.get("sort") || "street";
  return {
    q: (params.get("q") || "").trim(),
    street: params.get("street") || "",
    sort: SORTS.includes(sort) ? sort : "street",
  };
}

export function writeState(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.street) params.set("street", state.street);
  if (state.sort && state.sort !== "street") params.set("sort", state.sort);
  const query = params.toString();
  return query ? `?${query}` : "";
}

function wholeNumber(query) {
  return /^\d+$/.test(query) ? Number(query) : null;
}

export function matchesQuery(row, query) {
  const q = query.trim();
  if (!q) return true;
  if (row.map_lot.toLowerCase() === q.toLowerCase()) return true;
  const number = wholeNumber(q);
  if (number !== null) {
    return row.master_number === number || row.parcel_number === number;
  }
  const hay = fold([
    row.master_address,
    row.parcel_address,
    row.street,
    row.map_lot,
    String(row.master_number),
    String(row.parcel_number),
  ].join(" "));
  const needle = fold(q);
  if (hay.includes(needle)) {
    // Keep a typed house number whole when it appears in the query text.
    const leading = /^(\d+)\b/.exec(q);
    if (!leading) return true;
    const n = Number(leading[1]);
    return row.master_number === n || row.parcel_number === n;
  }
  return false;
}

export function filterRows(rows, state) {
  return rows.filter((row) => {
    if (state.street && row.street !== state.street) return false;
    return matchesQuery(row, state.q);
  });
}

export function sortRows(rows, sort) {
  const copy = rows.slice();
  if (sort === "difference") {
    copy.sort((a, b) => b.difference - a.difference || a.street.localeCompare(b.street) || a.master_number - b.master_number);
  } else if (sort === "difference-asc") {
    copy.sort((a, b) => a.difference - b.difference || a.street.localeCompare(b.street) || a.master_number - b.master_number);
  } else {
    copy.sort((a, b) => a.street.localeCompare(b.street) || a.master_number - b.master_number || a.map_lot.localeCompare(b.map_lot));
  }
  return copy;
}

export function apply(rows, state) {
  return sortRows(filterRows(rows, state), state.sort);
}

export function streetsOf(rows) {
  return [...new Set(rows.map((row) => row.street))].sort((a, b) => a.localeCompare(b));
}
