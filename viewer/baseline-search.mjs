// Search for the 2D parcel map. House numbers and City alternate addresses come from
// the same matcher as Walk and the atlas. Landmark names stay on the substring match
// the map already used, so a place such as Longfellow House still appears.
import { createSearch, norm } from "./addresses.mjs";

export { addressesByLot, addressList, createSearch, norm, placeAddressTip } from "./addresses.mjs";

function landmarkIndex(buildings) {
  const items = [];
  for (const b of buildings) {
    if (!b[9]?.name) continue;
    const lot = b[5]?.[0]?.[0];
    if (lot == null) continue;
    items.push({
      lot,
      building: b,
      terms: [b[9].name, b[9].address].filter(Boolean).map(norm),
    });
  }
  return items;
}

function landmarkHits(landmarks, text) {
  const query = norm(text);
  if (!query) return [];
  const rank = [];
  for (const item of landmarks) {
    if (!item.terms.some((term) => term.includes(query))) continue;
    rank.push([
      item.terms.includes(query) ? 0 : item.terms.some((term) => term.startsWith(query)) ? 1 : 2,
      item,
    ]);
  }
  rank.sort((a, b) => a[0] - b[0]);
  return rank.map(([, item]) => ({
    lot: item.lot,
    label: item.building[9].name,
    landmark: item.building,
  }));
}

export function matchingLandmark(parcel, text) {
  const query = norm(text);
  if (!query) return null;
  return parcel?.landmarks?.find((b) =>
    [b[9].name, b[9].address].some((value) => value && norm(value).includes(query)),
  ) || null;
}

// parcels: [address, map-lot, loc_id, ...]. buildings: footprint rows with optional landmark notes.
export function createMapSearch(parcels, buildings, addresses = []) {
  const search = createSearch(parcels, addresses);
  const landmarks = landmarkIndex(buildings);
  return function mapSearch(text, limit = 10) {
    const typed = text.trim();
    if (!typed) return [];
    const places = landmarkHits(landmarks, typed);
    const hits = search(typed, limit);
    // A house number, map-lot or parcel ID is an address query. A name can be a landmark.
    const numbered = /^\d/.test(typed);
    const seen = new Set();
    const merged = [];
    for (const hit of numbered ? [...hits, ...places] : [...places, ...hits]) {
      const key = hit.point ? "p:" + hit.label : hit.lot;
      if (key == null || seen.has(key)) continue;
      seen.add(key);
      merged.push(hit);
      if (merged.length === limit) break;
    }
    return merged;
  };
}
