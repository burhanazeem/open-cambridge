// The walk catalog uses the original footprint row and primary parcel. An address
// or a reused building ID alone cannot distinguish structures on a shared site.
const collections = [
  ["Site history", "data/site-history.json", "event_date"],
  ["Assessment notes", "data/assessment-notes.json", "roll"],
];
const cache = new Map();
const text = (s) => typeof s === "string" && s.trim().length > 0 && !/[<>\u0000-\u001f]/u.test(s);

function valid(record, dateField) {
  if (!Number.isSafeInteger(record?.row) || record.row < 1) return false;
  const fields = ["building", "parcel", "address", "kind", "description", "qualification",
    "publisher", "source", "checked", dateField];
  if (Object.keys(record).length !== fields.length + 1 || !fields.every((k) => text(record[k]))) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(record.checked)) return false;
  if (dateField === "roll" && (record.kind !== "Assessment" || !/^FY\d{4}$/.test(record.roll))) return false;
  if (dateField === "event_date" && record.kind === "Assessment") return false;
  if (!/^https:\/\/[^/]/i.test(record.source) || /[\s"'\\]/u.test(record.source)) return false;
  const url = new URL(record.source);
  return url.protocol === "https:" && !url.username && !url.password;
}

async function read(path, dateField) {
  const response = await fetch(path);
  if (!response.ok) throw Error(path);
  const data = await response.json();
  if (!Array.isArray(data) || !data.every((r) => valid(r, dateField))) throw Error(path);
  if (new Set(data.map((r) => r.row)).size !== data.length) throw Error(path);
  return data;
}

function collection([, path, dateField]) {
  // Share the in-flight promise. Retry only the failed file on the next selection.
  if (!cache.has(path)) {
    cache.set(path, read(path, dateField).catch(() => {
      cache.delete(path);
      return null;
    }));
  }
  return cache.get(path);
}

// Return plain records. The caller must use textContent for labels and descriptions.
export async function recordsFor(b, p) {
  const result = { events: [], profiles: [], unavailable: [] };
  if (b?.[2] !== "BLDG" || !Number.isSafeInteger(b[4]) || !text(b[0]) || !text(p?.[2]) || !text(p[0])) {
    return result;
  }
  const data = await Promise.all(collections.map(collection));
  const matches = (r) => r.row === b[4] && r.building === b[0] && r.parcel === p[2] && r.address === p[0];
  for (const [i, key] of ["events", "profiles"].entries()) {
    if (data[i] === null) result.unavailable.push(collections[i][0]);
    else result[key] = data[i].filter(matches);
  }
  return result;
}
