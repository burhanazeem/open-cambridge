// Keep the history file optional. Loading, editing and saving the front of a
// postcard work even when the catalog is unavailable.
let catalog;
export async function history() {
  if (!catalog) catalog = fetch("../data/site-history.json").then(response => {
    if (!response.ok) throw Error("Site history unavailable");
    return response.json();
  }).catch(error => { catalog = null; throw error; });
  return catalog;
}

function usable(record) {
  const fields = ["event_date","address","kind","description","qualification","publisher","source"];
  if (!fields.every(field => typeof record?.[field] === "string" && record[field].trim())) return false;
  try {
    const url = new URL(record.source);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
}

export function stories(records, view, locate) {
  if (!Array.isArray(records)) return [];
  const matches = [];
  for (const record of records) {
    if (!usable(record)) continue;
    const place = locate(record);
    if (!place) continue;
    const feet = Math.hypot(place.cx - view.x, place.cy - view.y);
    matches.push({ record, place, feet });
  }
  matches.sort((a,b) => a.feet - b.feet || a.place.row - b.place.row);
  // Include the selected building first. Reserve one slot for a nearby
  // non-permit story so a cluster of roof permits can't crowd it out.
  const exact = matches.filter(s => s.place.loc === view.loc && s.place.label === view.label);
  const selected = view.row ? matches.find(s => s.place.row === view.row) : exact.length === 1 ? exact[0] : null;
  const other = matches.find(s => !s.record.kind.startsWith("Permit"));
  return [...new Set([selected, other, ...matches].filter(Boolean))].slice(0,5);
}

export function when(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Date(value + "T00:00:00Z").toLocaleDateString("en-US", { dateStyle:"long", timeZone:"UTC" });
}

export function distance(feet) {
  if (feet < 50) return "Within 50 ft of the print center";
  const value = feet < 1320 ? Math.round(feet / 50) * 50 + " ft" : (feet / 5280).toFixed(1) + " mi";
  return "About " + value + " from the print center";
}
