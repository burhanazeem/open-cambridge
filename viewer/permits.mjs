// The City's new construction permits for one parcel, from permits.py.
const portal = "https://cambridgema.portal.opengov.com/records/";
const day = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).toLocaleDateString("en-US",
    { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }) : "";
};
const count = (n, digits = 0) => (n > 0 ? n.toLocaleString("en-US", { maximumFractionDigits: digits }) : "");

export const permitsFor = (all, parcel) =>
  (Object.hasOwn(all || {}, parcel) ? all[parcel] : []).filter((r) => /^\d+$/.test(r.record));

// Find a record named in a link, such as walk.html?permit=1406551.
export function permitNamed(all, record) {
  for (const [parcel, list] of Object.entries(all || {})) {
    const found = list.find((r) => r.model && r.record === record);
    if (found) return { ...found, parcel };
  }
}

export const permitURL = (r) => portal + r.record;
export function permitLines(r) {
  return [
    ["Status", r.status], ["Issued", day(r.issued)], ["Applied", day(r.applied)],
    ["Stories", count(r.stories, 1)], ["Height", r.height > 0 ? count(r.height, 2) + " ft" : ""],
    ["Homes", count(r.homes)], ["Floor area", r.area > 0 ? count(r.area) + " ft²" : ""], ["Use", r.use],
  ].filter(([, value]) => value);
}
