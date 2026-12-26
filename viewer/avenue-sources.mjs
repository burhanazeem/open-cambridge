// Link to the source in its own context. No photograph bytes in the viewer.
import grid from "../evidence/records/avenue-675-window-grid.json" with { type: "json" };
import corner from "../evidence/records/avenue-675-mass-ave.json" with { type: "json" };
import rear from "../evidence/records/avenue-678-rear.json" with { type: "json" };
import western from "../evidence/records/avenue-678-front.json" with { type: "json" };
import sign from "../evidence/records/avenue-678-corner.json" with { type: "json" };
import dowse from "../evidence/records/central-square-corner-shops.json" with { type: "json" };
import bank from "../evidence/records/avenue-689-columns.json" with { type: "json" };
import essex from "../evidence/records/avenue-617-essex.json" with { type: "json" };
import blick from "../evidence/records/avenue-617-blick.json" with { type: "json" };
import shops from "../evidence/records/avenue-600-shopfront.json" with { type: "json" };
import target from "../evidence/records/avenue-564-corner.json" with { type: "json" };
import rogers from "../evidence/records/avenue-77-rogers.json" with { type: "json" };
import stratton from "../evidence/records/avenue-84-stratton.json" with { type: "json" };
import labs from "../evidence/records/avenue-220-labs.json" with { type: "json" };
import firehouse from "../evidence/records/avenue-378-firehouse.json" with { type: "json" };
import post from "../evidence/records/avenue-770-post.json" with { type: "json" };
import hall from "../evidence/records/avenue-795-hall.json" with { type: "json" };
import clock from "../evidence/records/avenue-795-clock.json" with { type: "json" };
import ymca from "../evidence/records/avenue-820-ymca.json" with { type: "json" };
import panels from "../evidence/records/avenue-1007-panels.json" with { type: "json" };
import ribbons from "../evidence/records/avenue-1050-ribbons.json" with { type: "json" };
import glazing from "../evidence/records/avenue-1120-glazing.json" with { type: "json" };
import books from "../evidence/records/avenue-1256-books.json" with { type: "json" };
import coop from "../evidence/records/avenue-1400-coop.json" with { type: "json" };
import exchange from "../evidence/records/avenue-1815-exchange.json" with { type: "json" };
import arches from "../evidence/records/avenue-2067-arches.json" with { type: "json" };
import pemberton from "../evidence/records/avenue-2225-pemberton.json" with { type: "json" };
import station from "../evidence/records/avenue-1845-station.json" with { type: "json" };
import signs from "../evidence/records/avenue-2388-signs.json" with { type: "json" };
import front from "../evidence/records/avenue-2234-front.json" with { type: "json" };
import smith from "../evidence/records/avenue-1350-smith.json" with { type: "json" };
import maseeh from "../evidence/records/avenue-305-maseeh.json" with { type: "json" };
import straus from "../evidence/records/avenue-1341-straus.json" with { type: "json" };
import savings from "../evidence/records/avenue-1378-bank.json" with { type: "json" };
import read from "../evidence/records/avenue-1380-read.json" with { type: "json" };
import readCorner from "../evidence/records/avenue-1380-corner.json" with { type: "json" };
import { studyFor } from "./avenue-catalog.mjs";

const details = {
  7623: [["Straus Hall · 2014", straus]],
  16981: [["Bank pediment · undated", savings]],
  16736: [
    ["Read Block · 1997", read, 15],
    ["Corner photograph · 2015", readCorner],
  ],
  3741: [["Maseeh Hall · 2011", maseeh]],
  17064: [["Portico and lettering · 2017", rogers]],
  3922: [["Student Center · 2017", stratton]],
  4216: [["Laboratory windows · 2017", labs]],
  14103: [["Firehouse · 2017", firehouse]],
  4955: [["Post office · 2010", post]],
  5030: [
    ["City Hall · 2017", hall],
    ["Tower clock · 2007", clock],
  ],
  4990: [["YMCA · 2017", ymca]],
  5325: [["Wall panels · 2010", panels]],
  5541: [["Window bands · 2022", ribbons]],
  5929: [["Glazing · 2020", glazing]],
  16717: [["Bookshop · 2021", books]],
  16995: [["Harvard Coop · 2017", coop]],
  11802: [["Porter Exchange · 2017", exchange]],
  12501: [["Arches · 2017", arches]],
  12992: [["Pemberton Farms · undated", pemberton]],
  11891: [["Porter Station · undated", station]],
  16842: [["Storefronts · undated", signs]],
  12928: [["Shop signs · undated", front]],
  7110: [["Smith Center · 2025", smith]],
  14508: [
    ["Window grid · 2006", grid],
    ["Bank sign · 2026", corner],
  ],
  14433: [
    ["Street elevation · 2023 filing", western, 28],
    ["Rear wall · 2023 filing", rear, 30],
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
