import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ROOT = new URL("..", import.meta.url);
const reviewSource = readFileSync(new URL("verify/review.js", ROOT), "utf8");
const index = JSON.parse(readFileSync(new URL("verify/buildings.json", ROOT), "utf8"));
const digest = index.inputs["data/building-dates.csv"];

class El {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.attrs = {};
    this.dataset = {};
    this.className = "";
    this.textContent = "";
    this.value = "";
    this.disabled = false;
    this.href = "";
    this.target = "";
    this.rel = "";
    this.title = "";
    this.onclick = null;
    this.oninput = null;
    this.onchange = null;
  }
  append(...nodes) {
    for (const node of nodes) this.children.push(node);
    if (this.tagName === "SELECT" && !this.value && this.children[0]) this.value = this.children[0].value;
  }
  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }
  setAttribute(name, value) {
    this.attrs[name] = String(value);
    if (name.startsWith("data-")) this.dataset[name.slice(5)] = String(value);
  }
  getAttribute(name) {
    return this.attrs[name];
  }
  showModal() {
    this.open = true;
  }
  close() {
    this.open = false;
  }
  focus() {}
  select() {}
  scrollIntoView() {}
}

function walk(node, visit) {
  visit(node);
  for (const child of node.children || []) walk(child, visit);
}

function textOf(node) {
  if (!node) return "";
  if (!node.children?.length) return node.textContent || "";
  return (node.textContent || "") + node.children.map(textOf).join("");
}

async function openIndex(search) {
  const ids = {};
  for (const id of ["filter", "q", "count", "prev", "next", "totals", "results", "reset", "title", "text", "copy", "prompt", "close"]) {
    ids[id] = new El(id === "filter" ? "select" : id === "q" || id === "text" ? "textarea" : "div");
  }
  ids.filter.value = "all";
  const fetches = [];
  const context = {
    console,
    URL,
    URLSearchParams,
    Option: function Option(name, value) {
      const option = new El("option");
      option.textContent = name;
      option.value = value;
      return option;
    },
    document: {
      getElementById: (id) => ids[id],
      createElement: (tag) => new El(tag),
    },
    location: { pathname: "/verify/", search },
    history: { replaceState() {} },
    fetch: async (url) => {
      fetches.push(String(url));
      if (String(url) !== "buildings.json") throw new Error("unexpected fetch " + url);
      return { ok: true, json: async () => index };
    },
  };
  vm.createContext(context);
  vm.runInContext(reviewSource, context);
  for (let i = 0; i < 50; i++) {
    if (ids.results.children.length || ids.count.textContent.startsWith("No matching") || ids.count.textContent.startsWith("Couldn")) break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return { ids, fetches };
}

function cardLinks(card) {
  const links = [];
  walk(card, (node) => {
    if (node.tagName === "A") links.push(node);
  });
  return links;
}

function relatedLink(card) {
  return cardLinks(card).find((a) => a.textContent === "Find related issues ↗");
}

test("related-issue searches differ by row and leave the snapshot visible on the card", async () => {
  const first = await openIndex("?q=%2314508");
  const second = await openIndex("?q=%236156");
  assert.equal(first.ids.results.children.length, 1);
  assert.equal(second.ids.results.children.length, 1);
  const a = relatedLink(first.ids.results.children[0]);
  const b = relatedLink(second.ids.results.children[0]);
  assert.ok(a && b);
  assert.notEqual(a.href, b.href);
  for (const [row, link] of [[14508, a], [6156, b]]) {
    const url = new URL(link.href);
    assert.equal(url.origin + url.pathname, "https://github.com/burhanazeem/open-cambridge/issues");
    const q = url.searchParams.get("q");
    assert.equal(q, 'is:issue ("row ' + row + '" OR "Footprint ' + row + '")');
    assert.equal(link.target, "_blank");
    assert.match(link.rel, /noopener/);
  }
  assert.match(textOf(first.ids.results.children[0]), new RegExp("Snapshot · Building dates CSV SHA-256 " + digest));
  assert.match(textOf(second.ids.results.children[0]), new RegExp("Snapshot · Building dates CSV SHA-256 " + digest));
});

test("searches cover the wording of handwritten reports as well as the correction form", async () => {
  for (const [row, phrase] of [
    [14508, "Footprint 14508"], // #25
    [14586, "row 14586"], // #51
    [11919, "row 11919"], // #38
    [3633, "row 3633"], // #48
  ]) {
    const { ids } = await openIndex("?q=%23" + row);
    const url = new URL(relatedLink(ids.results.children[0]).href);
    const query = url.searchParams.get("q");
    assert.ok(query.includes('"' + phrase + '"'));
    assert.ok(!query.includes(digest));
  }
});

test("opening a building never queries GitHub and leaves the private draft intact", async () => {
  const { ids, fetches } = await openIndex("?q=%2314508");
  assert.deepEqual(fetches, ["buildings.json"]);
  assert.equal(fetches.some((url) => /github\.com/i.test(url)), false);
  const card = ids.results.children[0];
  const correction = cardLinks(card).find((a) => a.textContent === "Suggest a correction ↗");
  assert.ok(correction);
  const draft = new URL(correction.href);
  assert.equal(draft.origin + draft.pathname, "https://github.com/burhanazeem/open-cambridge/issues/new");
  assert.match(draft.searchParams.get("title"), /^\[Evidence\] Footprint 14508 /);
  assert.match(draft.searchParams.get("body"), /Footprint row 14508 /);
  assert.match(draft.searchParams.get("body"), new RegExp("Building dates CSV SHA-256 " + digest));
  const help = [...card.children[2].children].find((node) => node.tagName === "BUTTON" && node.textContent === "Research help");
  assert.ok(help);
  help.onclick();
  assert.equal(ids.prompt.open, true);
  assert.match(ids.text.value, /Do not post, contact anyone, pay, or modify the repository/);
  assert.match(ids.text.value, /row 14508/);
  assert.deepEqual(fetches, ["buildings.json"]);
});

test("review.js only fetches the local building index", () => {
  const fetches = [...reviewSource.matchAll(/\bfetch\s*\(/g)];
  assert.equal(fetches.length, 1);
  assert.match(reviewSource, /fetch\("buildings\.json"\)/);
  assert.doesNotMatch(reviewSource, /api\.github\.com/);
  assert.match(reviewSource, /Find related issues/);
});

function rowsOnPage(ids) {
  return ids.results.children.map((card) => {
    const match = textOf(card).match(/#(\d+) · ID /);
    return match ? Number(match[1]) : null;
  });
}

function matchCount(ids) {
  const match = ids.count.textContent.match(/of ([\d,]+) footprints/);
  return match ? Number(match[1].replace(/,/g, "")) : 0;
}

test("a house number matches whole, including a lot's City address", async () => {
  const longer = await openIndex("?q=" + encodeURIComponent("245 Cambridge St"));
  assert.equal(rowsOnPage(longer.ids).includes(7434), false);
  assert.equal(rowsOnPage(longer.ids).includes(16659), true);
  assert.equal(matchCount(longer.ids), 1);

  const exact = await openIndex("?q=" + encodeURIComponent("1245 Cambridge St"));
  assert.deepEqual(rowsOnPage(exact.ids), [7434]);

  const parcel = await openIndex("?q=" + encodeURIComponent("815 Massachusetts Ave"));
  assert.equal(rowsOnPage(parcel.ids).includes(5030), true);
  assert.equal(rowsOnPage(parcel.ids).includes(11802), false);
});

test("City Master Addresses find the assessing lot", async () => {
  for (const [query, row, lot] of [
    ["795 Massachusetts Ave", 5030, "118-33"],
    ["795 Mass Ave", 5030, "118-33"],
    ["20 Hubbard Ave", 11919, "202-56"],
  ]) {
    const { ids } = await openIndex("?q=" + encodeURIComponent(query));
    assert.equal(rowsOnPage(ids).includes(row), true, query);
    assert.match(textOf(ids.results.children[0]), new RegExp("Lot " + lot));
  }
});

test("search still finds buildings by ID, map-lot, street and parcel address", async () => {
  const byId = await openIndex("?q=" + encodeURIComponent("517-38"));
  assert.equal(rowsOnPage(byId.ids).includes(5030), true);

  const byLot = await openIndex("?q=" + encodeURIComponent("118-33"));
  assert.deepEqual(rowsOnPage(byLot.ids), [5030]);

  const byStreet = await openIndex("?q=" + encodeURIComponent("Hubbard Ave"));
  assert.equal(rowsOnPage(byStreet.ids).includes(11919), true);
  assert.ok(matchCount(byStreet.ids) >= 1);

  const byParcel = await openIndex("?q=" + encodeURIComponent("16 Hubbard Ave"));
  assert.equal(rowsOnPage(byParcel.ids).includes(11919), true);

  const assessing = await openIndex("?q=" + encodeURIComponent("815 Massachusetts Ave"));
  assert.equal(rowsOnPage(assessing.ids).includes(5030), true);
});

test("material search finds wall records and keeps descriptions separate from wall evidence", async () => {
  const { ids } = await openIndex("?q=MeTaL&filter=unreviewed");
  // 43 Smith Pl has a metal wall record and no individual notes.
  assert.ok(rowsOnPage(ids).includes(2702));
  assert.ok(!rowsOnPage(ids).includes(17973));

  // 290 Binney St mentions a metal lattice but has no assessed wall material.
  ids.filter.value = "no_wall";
  ids.filter.onchange();
  assert.ok(!rowsOnPage(ids).includes(2702));
  assert.ok(rowsOnPage(ids).includes(17973));
});

test("notes cannot turn a longer house number into a matching address", async () => {
  const { ids } = await openIndex("");
  for (const [text, row] of [
    ["124 Massachusetts Ave", 5941],
    ["161 Mass Ave", 18015],
    ["22 Jacobs St", 17875],
  ]) {
    ids.q.value = text;
    ids.q.oninput();
    assert.ok(!rowsOnPage(ids).includes(row), text);
  }
  ids.q.value = "222 Jacobs Street";
  ids.q.oninput();
  assert.ok(rowsOnPage(ids).includes(17875));
  ids.q.value = "North American headquarters";
  ids.q.oninput();
  assert.ok(rowsOnPage(ids).includes(17875));
});
