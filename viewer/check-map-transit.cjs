// Optional parcel-map browser regression. Serve the checkout locally, then run
// NODE_PATH=/path/to/playwright/node_modules node viewer/check-map-transit.cjs http://127.0.0.1:8000/
// Uses the checked-in map and routes. No requests to live feeds or imagery services.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8000/");

// Synthetic MBTA V3 reports near Central Square.
function reports(now) {
  const at = seconds => new Date(now + seconds * 1000).toISOString();
  const link = (type, id) => ({ data: { type, id } });
  const relationships = { route: link("route", "Red"), trip: link("trip", "test-trip"), stop: link("stop", "70070") };
  const trip = { type: "trip", id: "test-trip", attributes: { headsign: "Alewife" }, relationships: { route: relationships.route } };
  const vehicle = { type: "vehicle", id: "test-train", relationships,
    attributes: { latitude: 42.365, longitude: -71.103, updated_at: at(-1), label: "1800" } };
  const stop = { type: "stop", id: "70070", attributes: { name: "Central" },
    relationships: { parent_station: link("stop", "place-cntsq") } };
  const schedule = { type: "schedule", id: "test-time", relationships,
    attributes: { stop_sequence: 1, departure_time: at(200), pickup_type: 0 } };
  const prediction = { type: "prediction", id: "test-call", attributes: { stop_sequence: 1, departure_time: at(380) },
    relationships: { ...relationships, vehicle: link("vehicle", vehicle.id), schedule: link("schedule", schedule.id) } };
  return {
    positions: { data: [vehicle], included: [trip] },
    predictions: { data: [prediction], included: [vehicle, trip, stop, schedule] },
  };
}

async function check(page, phone) {
  const errors = [], now = Date.now();
  const { positions, predictions } = reports(now);
  let bikePolls = 0, mbtaPolls = 0;
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(12000);
  await page.clock.install({ time: new Date(now) });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === base.origin) return route.continue();
    if (url.hostname === "api-v3.mbta.com") {
      mbtaPolls++;
      if (url.pathname === "/predictions") return route.fulfill({ json: predictions });
      const train = url.searchParams.get("filter[route]")?.split(",").includes("Red");
      return route.fulfill({ json: train ? positions : { data: [] } });
    }
    if (url.pathname.endsWith("/station_information.json")) {
      const station = { region_id: "8", station_id: "s1", lon: -71.10324, lat: 42.3659, name: "Test station", capacity: 8 };
      return route.fulfill({ json: { data: { stations: [station] } } });
    }
    if (url.pathname.endsWith("/station_status.json")) {
      if (++bikePolls === 3) return route.fulfill({ status: 503 });
      const status = { station_id: "s1", is_installed: 1, is_returning: 1, is_renting: 1,
        num_bikes_available: bikePolls === 2 ? 0 : bikePolls, num_docks_available: bikePolls === 2 ? 8 : 8 - bikePolls, last_reported: Math.floor(now / 1000) };
      return route.fulfill({ json: { data: { stations: [status] } } });
    }
    return route.abort();
  });
  const wait = (selector, text) => page.waitForFunction(([id, part]) =>
    document.querySelector(id)?.textContent.includes(part), [selector, text]);
  const params = () => new URLSearchParams(new URL(page.url()).hash.slice(1));
  const paint = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

  // The station is at the center of the map, initially behind the historical image.
  await page.goto(new URL("baseline.html#x=2390&y=-4387&w=1100&bikes=1&air=0&year=1978&split=70", base).href);
  await wait("#bikesDetail", "1 bike");
  await paint();
  const map = await page.locator("#map").boundingBox();
  const x = map.x + map.width / 2, y = map.y + map.height / 2;
  await page.mouse.move(x, y);
  assert.equal(await page.isVisible("#railTip"), false);
  await page.mouse.click(x, y);
  assert.equal(await page.textContent("#bikesPick"), "");
  await page.press("#splitter", "Home");
  await paint();
  if (!phone) {
    await page.mouse.move(x + 1, y);
    await wait("#railTip", "Test station");
    assert.ok(await page.isVisible("#railTip"));
  }
  await page.mouse.click(x, y);
  await wait("#bikesPick", "1 bike");
  await page.focus("#bikesPick a");
  for (const [ms, expected] of [[61000, "0 bikes"], [61000, "No current count"], [16000, "4 bikes"]]) {
    await page.clock.fastForward(ms);
    await wait("#bikesPick", expected);
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector("#bikesPick a")), true);
    assert.equal(await page.isVisible("#railTip"), false);
  }
  await page.uncheck("#bikes");
  await page.clock.fastForward(61000);
  assert.equal(bikePolls, 4);
  assert.equal(mbtaPolls, 0);
  assert.equal(await page.textContent("#bikesPick"), "");
  assert.equal(params().has("bikes"), false);

  // Reload via the server so the board opens while the route options are still loading.
  await page.clock.setFixedTime(new Date(now));
  const saved = { bus: "70", rail: "history", ry: "1939", bikes: "1", year: "1978", split: "70",
    square: "brattle", shops: "food", air: "0", dates: "1", transit: "1" };
  const checkSaved = () => {
    for (const [name, value] of Object.entries(saved)) assert.equal(params().get(name), value, name);
  };
  const query = new URLSearchParams({ ...saved, x: 2390, y: -4387, w: 1100, departures: "place-cntsq" });
  await page.goto(new URL("baseline.html?check=board#" + query, base).href);
  await page.waitForSelector(".tp-row");
  await wait("#railDetail", "1 train");
  await wait("#busDetail", "routes");
  assert.equal(await page.inputValue("#busRoute"), "");
  assert.equal(await page.isVisible("#splitter"), false);
  assert.equal(await page.getAttribute("#railKey [aria-pressed=true]", "data-rail"), "live");
  assert.ok(await page.locator("#tripPanel").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  checkSaved();
  if (phone) {
    const portrait = page.viewportSize();
    for (const viewport of [{ width: 320, height: 568 }, { width: 667, height: 375 }, portrait]) {
      await page.setViewportSize(viewport);
      await paint();
      const canvas = await page.locator("#map").boundingBox(), zoom = await page.locator("#zoom").boundingBox();
      assert.ok(canvas.height > 180, "map remains visible with departures");
      assert.ok(zoom.y >= canvas.y && zoom.y + zoom.height <= canvas.y + canvas.height, "zoom controls fit on map");
    }
  }

  await page.click(".tp-color");
  await page.click(".tp-row");
  await wait(".tp-follow", "Stop following");
  const link = new URL(await page.getAttribute(".tp-ride", "href"), base);
  assert.equal(link.pathname, new URL("walk.html", base).pathname);
  assert.equal(link.searchParams.get("bikes"), "1");
  for (const [key, value] of Object.entries({ trip: "test-trip", route: "Red", vehicle: "test-train", tripColors: "delay" })) {
    assert.equal(link.searchParams.get(key), value);
    assert.equal(params().get(key), value);
  }
  await page.press("#map", "ArrowLeft");
  await wait(".tp-follow", "Follow vehicle");
  await page.click(".tp-follow");
  await wait(".tp-follow", "Stop following");
  await page.click(".tp-close");
  await wait("#railDetail", "1939");
  await wait("#busDetail", "Route 70");
  checkSaved();
  for (const key of ["trip", "departures", "route", "vehicle", "tripColors"]) assert.equal(params().has(key), false);
  assert.equal(await page.getAttribute("#railKey [aria-pressed=true]", "data-rail"), "history");
  assert.equal(await page.inputValue("#busRoute"), "70");
  assert.equal(await page.getAttribute("#splitter", "aria-valuenow"), "70");
  assert.ok(await page.isVisible("#splitter"));

  // A hidden layer stays off when the board closes, with its last filter intact.
  await page.uncheck("#bus");
  await page.uncheck("#rail");
  await page.click("#departures");
  await page.waitForSelector(".tp-row");
  assert.equal(params().has("rail") || params().has("bus"), false);
  await page.click(".tp-close");
  assert.equal(await page.isChecked("#rail"), false);
  assert.equal(await page.isChecked("#bus"), false);
  await page.check("#rail");
  await page.check("#bus");
  await wait("#railDetail", "1939");
  await wait("#busDetail", "Route 70");
  checkSaved();
  assert.deepEqual(errors, []);
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const phone of [false, true]) {
      const viewport = phone ? { width: 390, height: 844 } : { width: 1160, height: 760 };
      const page = await browser.newPage({ viewport, isMobile: phone, hasTouch: phone });
      await check(page, phone);
      await page.close();
      console.log(phone ? "Phone" : "Desktop", "parcel map transit checks passed");
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
