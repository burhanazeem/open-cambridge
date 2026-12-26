// The City's new construction permits for one parcel, from permits.py.
const portal = "https://cambridgema.portal.opengov.com/records/";
const day = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  return m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).toLocaleDateString("en-US",
    { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }) : "";
};
const count = (n, digits = 0) => (n > 0 ? n.toLocaleString("en-US", { maximumFractionDigits: digits }) : "");

const active = (r) => r.status === "Active";
// Active permits come first, so a finished building never speaks for one still to come.
export const permitsFor = (all, parcel) =>
  (Object.hasOwn(all || {}, parcel) ? all[parcel] : []).filter((r) => /^\d+$/.test(r.record)).sort((a, b) => active(b) - active(a));

// Find a record named in a link, such as walk.html?permit=1406551.
export function permitNamed(all, record) {
  for (const [parcel, list] of Object.entries(all || {})) {
    const found = list.find((r) => r.record === record);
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

// One line for the card. Several permits can cover one project, so their homes are never added up.
export function permitSummary(list) {
  const open = list.filter(active), lead = open.length ? open : list;
  const year = (lead[0].issued || "").slice(0, 4), now = lead.filter((r) => (r.issued || "").slice(0, 4) === year);
  const homes = now[0].homes, known = homes > 0 && now.every((r) => r.homes === homes) && (now.length === 1 || homes > 1);
  // An active permit from an earlier year may already be a finished building.
  const coming = year >= "2026" && open.length > 0;
  return {
    title: coming ? "New construction coming" : "New construction permit" + (list.length === 1 ? "" : "s"),
    line: [
      known ? count(homes) + (homes === 1 ? " home" : " homes") : "",
      year ? "Permitted " + year : "",
      list.length > 1 && !known ? list.length + " permits" : "",
    ].filter(Boolean).join(" · "),
  };
}

// Every lot with new construction, for the atlas list and for Previous and Next in the walk.
// Lots with a measured 3D model come first, largest first. An active permit doesn't show that work has started.
export function permitSites(all, parcels, finished = false) {
  return parcels.flatMap((parcel, lot) => {
    const list = permitsFor(all, parcel);
    if (!list.length || !(finished || list.some(active))) return [];
    const drawn = list.find((r) => r.model);
    return [{ lot, list, model: drawn?.model || "", address: (drawn || list[0]).address,
      homes: Math.max(...list.map((r) => r.homes || 0)), issued: list[0].issued || "" }];
  }).sort((a, b) => !!b.model - !!a.model || (a.model ? b.homes - a.homes : 0) || b.issued.localeCompare(a.issued) || a.lot - b.lot);
}

// Pins that would touch share one pin with a count.
export function groupPins(pins, gap) {
  const groups = [];
  for (const pin of pins) {
    const near = groups.find((g) => Math.hypot(g.u - pin.u, g.v - pin.v) < gap);
    if (near) near.pins.push(pin);
    else groups.push({ u: pin.u, v: pin.v, pins: [pin] });
  }
  return groups;
}

// What the plans call themselves, and any later change the City approved. The City doesn't mark a whole set
// of plans as approved, so this doesn't either.
export function planStatus({ plans, change, changed, disclaimer } = {}) {
  return (plans ? '<p class="permitPlans"><span>' + plans + "</span>" + (change ? "<span>Revised</span>" : "") + "</p>" : "") +
    (change ? '<p class="permitChange">The City approved ' + change + " on " + day(changed) + ".</p>" : "") +
    (disclaimer ? '<p class="permitDisclaimer">' + disclaimer + "</p>" : "");
}

// The atlas and the walk share this card. Before the 3D view it leads with a picture of the building.
// `action` is the 3D link or the switch between today's building and the drawings, and `body` holds the details of each permit.
export function permitCard(list, { picture = "", action = "", steps = "", open = false, label = "Permit details", body = "" } = {}) {
  const { title, line } = permitSummary(list);
  return (picture ? '<img class="permitPicture" width="480" height="256" alt="3D model of the planned building" src="' + picture + '">' : "") +
    '<p class="permitNews"><strong>' + title + "</strong><span>" + line + "</span></p>" + action +
    planStatus(list.find((r) => r.model)) + steps +
    '<details id="permitDetails"' + (open ? " open" : "") + "><summary>" + label + "</summary>" + body +
    "<small>These are the City’s new construction permits since 2018. Renovations and demolitions aren’t included.</small></details>";
}
export const permitSteps = (n, total) => '<div class="permitSteps"><button data-step="-1">← Previous</button><small>' + (n + 1) + " of " + total +
  '</small><button data-step="1">Next →</button></div>';
