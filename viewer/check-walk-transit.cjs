// Optional Chrome regression. Serve the checkout locally, install playwright-core,
// then run node viewer/check-walk-transit.cjs http://127.0.0.1:8000/.
// The map, Walk and the MBTA route shapes are local. All live reports are synthetic.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8000/");

function reports(route, now, assignment = "current") {
  const train = route === "Red", id = train ? "1800" : "1852";
  const at = sec => new Date(now + sec * 1000).toISOString();
  const link = (type, id) => ({ data: { type, id } });
  const relationships = { route: link("route", route), trip: link("trip", "run-" + id),
    stop: link("stop", train ? "70070" : "1059") };
  const vehicle = { type: "vehicle", id, relationships: { ...relationships },
    attributes: { latitude: 42.3655, longitude: -71.10359, label: id, direction_id: 1, bearing: 316,
      updated_at: at(assignment === "stale" ? -130 : -5) } };
  if (train) vehicle.attributes.carriages = ["1800", "1801", "1802", "1803", "1804", "1805"].map(label => ({ label }));
  if (assignment === "changed") vehicle.relationships.trip = link("trip", "different-run");
  const trip = { type: "trip", id: "run-" + id, relationships: { route: relationships.route },
    attributes: { headsign: train ? "Alewife" : "Harvard" } };
  const stop = { type: "stop", id: relationships.stop.data.id, attributes: { name: "Central" },
    relationships: { parent_station: link("stop", "place-cntsq") } };
  const prediction = { type: "prediction", id: "call-" + id, attributes: { departure_time: at(330), stop_sequence: 1 },
    relationships: { ...relationships, vehicle: link("vehicle", id) } };
  return { vehicle, trip, stop, prediction };
}

async function check(page, phone) {
  let assignment = "current", offline = false, polls = 0, bikePolls = 0;
  const errors = [], now = Date.now();
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(20000);
  await page.clock.install({ time: new Date(now) });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === base.origin) return route.continue();
    if (url.hostname === "api-v3.mbta.com") {
      polls++;
      if (offline) return route.fulfill({ status: 503 });
      if (url.pathname === "/vehicles") {
        const train = url.searchParams.get("filter[route]").split(",").includes("Red");
        const { vehicle, trip } = reports(train ? "Red" : "1", now, assignment);
        return route.fulfill({ json: { data: [vehicle], included: [trip] } });
      }
      const id = url.searchParams.get("filter[trip]");
      const rows = ["Red", "1"].map(r => reports(r, now)).filter(r => !id || id === r.trip.id);
      const data = rows.map(r => r.prediction), included = rows.flatMap(r => [r.trip, r.vehicle, r.stop]);
      return route.fulfill({ json: { data, included } });
    }
    if (url.pathname.endsWith("/station_information.json")) {
      const station = { region_id: "8", station_id: "s1", lon: -71.10324, lat: 42.3659, name: "Test station", capacity: 8 };
      return route.fulfill({ json: { data: { stations: [station] } } });
    }
    if (url.pathname.endsWith("/station_status.json")) {
      bikePolls++;
      const station = { station_id: "s1", is_installed: 1, is_renting: 1, is_returning: 1,
        num_bikes_available: 3, num_docks_available: 5, last_reported: Math.floor(now / 1000) };
      return route.fulfill({ json: { data: { stations: [station] } } });
    }
    return route.abort();
  });
  const checked = id => page.isChecked("#" + id);
  const params = () => new URL(page.url()).searchParams;
  const waitForRide = type => page.waitForFunction(t => (document.body.dataset.riding || "") === t, type);
  const row = id => page.locator('.tp-row[data-key="run-' + id + '"]');
  const waitText = (selector, text) => page.waitForFunction(([s, v]) =>
    document.querySelector(s)?.textContent.includes(v), [selector, text]);
  await page.goto(new URL("walk.html?light=day&bike=1&bikes=1&buses=1&departures=place-cntsq", base).href);
  await row("1800").waitFor({ timeout: 45000 });
  assert.ok(bikePolls);
  assert.ok(await checked("buses"));
  assert.ok(await checked("bikes"));
  assert.ok(await page.locator("#tripPanel").evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await page.click(".tp-color");
  await row("1800").click();
  await waitForRide("train");
  assert.equal(await page.getAttribute("#bike", "aria-pressed"), "false");
  assert.ok(await checked("trains"));
  assert.ok(await checked("xray"));
  assert.equal(params().has("xray"), false);
  assert.equal(params().has("trains"), false);
  assert.equal(params().get("tripColors"), "delay");
  await page.click(".tp-fold");
  await page.click(".tp-fold");

  // Pick the second car, below the lead car in this fixed Central Square view.
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  if (phone) await page.touchscreen.tap(195, 445);
  else await page.mouse.click(806, 655);
  await page.click(".tp-vehicle summary");
  await waitText(".tp-vehicle", "Car 1801");
  await waitText(".tp-vehicle", "Car 2 of 6");
  await waitText(".tp-vehicle", "Underground");
  await waitForRide("train");
  await waitText(".tp-caption", "Following 1800");
  await page.click(".tp-vehicle summary");
  // Tour navigation should drop the ride in the new entry only.
  await page.click("#views summary");
  await page.selectOption("#avenueStops", "cantab");
  await page.waitForURL(/#massave=cantab$/);
  await page.waitForSelector("#cover", { state: "hidden" });
  await waitForRide("");
  assert.equal(params().has("trip"), false);
  assert.ok(await checked("bikes"));
  assert.equal(await checked("xray"), false);
  await page.goBack();
  await waitForRide("train");
  assert.equal(params().get("vehicle"), "1800");
  assert.equal(params().get("tripColors"), "delay");
  await page.click(".tp-itinerary .tp-row");
  await row("1852").waitFor();
  await waitForRide("");
  assert.equal(await checked("xray"), false);
  assert.equal(await checked("trains"), false);
  await row("1852").click();
  await waitForRide("bus");
  assert.ok(await checked("bikes"));
  assert.equal(params().get("trip"), "run-1852");
  assert.equal(params().get("vehicle"), "1852");

  // Same physical bus on another trip cannot take the camera with it.
  assignment = "changed";
  await page.clock.fastForward(16000);
  await waitForRide("");
  await waitText(".tp-caption", "no longer");
  assert.equal(await page.getAttribute("#bike", "aria-pressed"), "true");
  assert.ok(await checked("buses"));
  await page.click(".tp-back");
  await row("1800").waitFor();
  assignment = "stale";
  await row("1800").click();
  await waitText(".tp-caption", "no longer");
  assert.equal(await checked("xray"), false);
  assert.equal(await checked("trains"), false);
  offline = true;
  await page.click(".tp-back");
  await waitText(".tp-state", "unavailable");
  offline = false;
  assignment = "current";
  await page.clock.fastForward(16000);
  await row("1800").waitFor();
  await page.click(".tp-close");
  for (const key of ["vehicle", "route", "trip", "departures", "tripColors"]) assert.equal(params().has(key), false);
  for (const key of ["bikes", "bike", "buses"]) assert.equal(params().get(key), "1");
  await page.click("#placeSettings summary");
  // A ride can turn on a temporary bus layer. Explicitly locating a bus
  // from that ride should leave it on when returning to the sidewalk.
  await page.uncheck("#buses");
  await page.click("#departures");
  await row("1852").click();
  await waitForRide("bus");
  assert.equal(params().has("buses"), false);
  await page.click("#placeSettings summary");
  await page.click(phone ? "#nearestBus" : "#routeOne");
  await waitForRide("");
  await page.waitForSelector("#tripPanel", { state: "hidden" });
  assert.ok(await checked("buses"), "bus finder keeps the located vehicle visible");
  assert.equal(params().get("buses"), "1");
  assert.equal(params().get("bikes"), "1");
  await waitText("#notice", "MBTA report");
  await page.click("#placeSettings summary");
  await page.uncheck("#buses");
  await page.uncheck("#bikes");
  await page.click("#placeSettings summary");
  const stopped = [polls, bikePolls];
  await page.clock.fastForward(61000);
  assert.deepEqual([polls, bikePolls], stopped);
  assert.equal(params().get("bike"), "1");
  assert.deepEqual(errors, []);
  console.log(phone ? "Phone" : "Desktop", "Walk transit checks passed");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
  try {
    for (const phone of [false, true]) {
      const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 800 };
      const page = await browser.newPage({ viewport, isMobile: phone, hasTouch: phone, reducedMotion: "reduce" });
      try { await check(page, phone); }
      catch (e) {
        console.error(page.url(), await page.locator("#tripPanel").innerText({ timeout: 1000 }).catch(() => ""));
        throw e;
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
