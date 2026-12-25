// Link to the source in its own context. No photograph bytes in the viewer.
import grid from "../evidence/records/avenue-675-window-grid.json" with { type: "json" };
import corner from "../evidence/records/avenue-675-mass-ave.json" with { type: "json" };
import western from "../evidence/records/avenue-678-front.json" with { type: "json" };
import sign from "../evidence/records/avenue-678-corner.json" with { type: "json" };
import dowse from "../evidence/records/central-square-corner-shops.json" with { type: "json" };
import bank from "../evidence/records/avenue-689-columns.json" with { type: "json" };
import essex from "../evidence/records/avenue-617-essex.json" with { type: "json" };
import blick from "../evidence/records/avenue-617-blick.json" with { type: "json" };
import shops from "../evidence/records/avenue-600-shopfront.json" with { type: "json" };
import target from "../evidence/records/avenue-564-corner.json" with { type: "json" };
import { studyFor } from "./avenue-catalog.mjs";

const details = {
  14508: [
    ["Window grid · 2006", grid],
    ["Bank sign · 2026", corner],
  ],
  14433: [
    ["Street elevation · 2023 filing", western, 28],
    ["Corner sign · undated", sign],
  ],
  17034: [["Columns and inscription · 2017", bank]],
  16877: [["Shop signs · 2026", dowse]],
  16878: [
    ["Essex corner · 2025", essex],
    ["Blick · City report", blick, 29],
  ],
  14291: [["Storefronts · City report", shops, 30]],
  17028: [["Target corner · undated", target]],
};

export function photoLinks(b) {
  if (!studyFor(b)) return [];
  return (details[b[4]] || []).map(([name, record, page]) => ({
    name,
    url: record.source + (page ? "#page=" + page : ""),
    description: [record.credit, record.locator, record.limits].join(" "),
  }));
}
