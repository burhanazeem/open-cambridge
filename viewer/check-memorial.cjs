// Optional end-to-end test of the shipped pages. See walk/MEMORIAL.md.
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8000/");
const useWebKit = process.env.BROWSER === "webkit";
const phone = !!process.env.PHONE;
const rides = { bike: "4.05", car: "4.03", sweeper: "4.03" };

async function ride(page) {
  const { segments } = await import("./memorial-course.mjs");
  // Speed up the frame clock. Use real input, physics, WebGL, storage and UI.
  await page.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (fn) => frame((t) => fn(25 * t));
  });
  await page.goto(new URL("memorial.html", base).href);
  const ready = async () => {
    await page.waitForSelector("#race");
    await page.waitForSelector("#loading", { state: "hidden" });
    assert.equal(await page.getAttribute("[data-ride=bike]", "aria-pressed"), "true");
  };
  await ready();
  await page.click("#settings");
  await page.selectOption("#quality", "fast");
  await page.click("#done");
  await page.click("#explore");
  const stops = await page.locator("#jumps button").evaluateAll((buttons) =>
    buttons.map((button) => [button.dataset.d, button.firstChild.textContent]));
  assert.equal(stops.length, 18);
  for (const [station, name] of stops) {
    await page.click('#jumps button[data-d="' + station + '"]');
    assert.equal(await page.textContent("#location"), name);
    assert.equal(await page.textContent("#mode"), "Paused");
    await page.click("#more");
  }
  await page.click("#home");
  console.log("All 18 paused viewpoints");
  const best = {};
  for (const vehicle of Object.keys(rides)) {
    await page.click("[data-ride=" + vehicle + "]");
    const length = rides[vehicle];
    assert.equal(await page.textContent("#length"), length + " mi");
    assert.equal(await page.isVisible("#best"), false);
    for (const mode of ["race", "cruise"]) {
      await page.click("#" + mode);
      if (mode === "race") {
        assert.equal(await page.textContent("#timer"), "0:00.00");
        await page.keyboard.down("ArrowUp");
      }
      const seen = await page.evaluate(async () => {
        const el = (id) => document.getElementById(id);
        const deadline = performance.now() + 240000;
        const stops = [];
        let last = -1;
        do {
          await new Promise(requestAnimationFrame);
          const at = el("location").textContent;
          if (stops.at(-1) !== at) stops.push(at);
          const p = parseFloat(el("progress").style.width);
          if (!(p >= last && p <= 100)) throw new Error("Invalid progress at " + at);
          if (performance.now() > deadline) throw new Error("Stuck at " + at);
          last = p;
        } while (el("summary").hidden);
        if (last !== 100) throw new Error("Early finish");
        return stops;
      });
      await page.keyboard.up("ArrowUp");
      assert.deepEqual(seen, segments.map((s) => s[1]));
      if (mode === "race") {
        assert.equal(await page.textContent("#finishLabel"), "New personal best");
        assert.ok((await page.textContent("#result")).startsWith(length + " miles"));
        best[vehicle] = await page.textContent("#notice");
        assert.match(best[vehicle], /^[0-9]+:[0-5][0-9][.][0-9]{2}$/);
      } else {
        assert.equal(await page.textContent("#notice"), "Gerry’s Landing");
      }
      assert.ok((await page.textContent("#best")).endsWith(best[vehicle]));
      console.log(vehicle, mode, seen.length, "sectors", length, "miles");
    }
    await page.keyboard.press("r");
    assert.equal(await page.textContent("#mode"), "Cruise");
    await page.click("#pause");
    await page.click("#exit");
  }
  await page.reload();
  await ready();
  for (const [vehicle, time] of Object.entries(best)) {
    await page.click("[data-ride=" + vehicle + "]");
    assert.ok((await page.textContent("#best")).endsWith(time));
  }
  console.log("Restored all three personal bests");
}

async function walk(page) {
  const url = new URL("walk.html#riverbend", base).href;
  await page.goto(url);
  await page.waitForSelector("#cover", { state: "hidden" });
  assert.equal(await page.getAttribute("#bike", "aria-pressed"), "true");
  await page.click("#openSpot");
  const frame = page.frameLocator("#course iframe");
  const el = (id) => frame.locator("#" + id);
  await el("loading").waitFor({ state: "hidden" });
  await el("race").click();
  if (phone) {
    const pedal = frame.locator("[data-key=gas]");
    await pedal.tap();
    assert.equal(await el("hint").isVisible(), false);
  }
  await page.keyboard.down("w");
  await el("speed").filter({ hasText: /[1-9]/ }).waitFor();
  await page.keyboard.up("w");
  await el("more").click();
  const paused = await el("timer").textContent();
  await page.keyboard.press("w");
  await page.waitForTimeout(250);
  assert.equal(await el("timer").textContent(), paused);
  await el("done").click();
  await el("pause").click();
  await el("exit").click();
  await el("walk").click();
  await page.waitForSelector("#course iframe", { state: "detached" });
  assert.equal(page.url(), url);
  assert.equal(await page.getAttribute("#bike", "aria-pressed"), "true");
  await page.click("#bike");
  if (!await page.isVisible("#raw")) await page.click("#placeSettings summary");
  await page.click("#raw");
  await page.waitForURL(/~geometry/);
  await page.reload();
  await page.waitForSelector("#cover", { state: "hidden" });
  assert.equal(await page.getAttribute("#bike", "aria-pressed"), "false");
  assert.match(page.url(), /#riverbend.*~geometry/);
  console.log("Walk, embedded ride, pause, return and reload passed");
}

async function main() {
  if (process.env.ONLY) assert.ok(["ride", "walk"].includes(process.env.ONLY));
  const browser = useWebKit ? await webkit.launch() : await chromium.launch({
    channel: "chrome", args: ["--enable-gpu", "--mute-audio"],
  });
  const errors = [];
  try {
    for (const check of [ride, walk]) {
      if (process.env.ONLY && process.env.ONLY !== check.name) continue;
      const page = await browser.newPage(phone
        ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }
        : { viewport: { width: 1056, height: 650 } });
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
      page.on("response", (r) => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
      await check(page);
      await page.close();
      assert.deepEqual(errors, []);
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
