// Optional end-to-end checks of the built pages. See STREET-DETAILS.md.
// Run against a local static server. No test hooks ship with the viewer.
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright-core");
const base = new URL(process.argv[2] || "http://127.0.0.1:8000/");
const phone = !!process.env.PHONE;
const useWebKit = process.env.BROWSER === "webkit";

async function race(page) {
  await page.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window);
    // Use normal frame timing through the quality calibration. Then exercise
    // the real render/streaming loop with the production delta cap.
    window.requestAnimationFrame = (fn) => raf((t) => fn(window.quickLap ? t * 10 : t));
  });
  await page.goto(new URL("circuit.html", base).href);
  await page.locator("#start:enabled").waitFor();
  assert.match(await page.textContent("#start"), /Start race/);
  await page.click("#triple");
  assert.equal(await page.getAttribute("#triple", "aria-pressed"), "true");
  const triple = process.env.LAPS === "3";
  if (!triple) await page.click("#single");
  await page.click("#start");
  await page.waitForSelector("body[data-mode=running]", { state: "attached" });
  await page.keyboard.down("ArrowUp");
  await page.waitForFunction(() => +document.getElementById("mph").textContent >= 15);
  const compact = !(await page.isVisible("#camera"));
  for (let i = 0; i < 3; i++) {
    if (compact) await page.keyboard.press("c");
    else await page.click("#camera");
  }
  await page.click("#pause");
  const timer = await page.textContent("#clock");
  await page.waitForTimeout(250);
  assert.equal(await page.textContent("#clock"), timer);
  assert.equal(await page.textContent("#heading"), "Paused");
  await page.keyboard.up("ArrowUp");
  await page.click("#start");
  await page.keyboard.down("ArrowUp");
  await page.keyboard.down("Space");
  await page.waitForFunction(() => document.body.classList.contains("fast"));
  await page.keyboard.up("Space");
  await page.evaluate(() => {
    window.quickLap = true;
  });
  const lap = await page.evaluate(async () => {
    const seen = [],
      times = [];
    const el = (id) => document.getElementById(id);
    let prev = performance.now(),
      remaining = Infinity;
    const deadline = prev + 300000 * (el("of").textContent.includes("3") ? 3 : 1);
    do {
      await new Promise(requestAnimationFrame);
      const name = el("street").textContent;
      if (seen.at(-1) !== name) seen.push(name);
      const distance = parseFloat(el("remaining").textContent);
      if (!(distance >= 0 && distance <= remaining)) throw Error("Invalid distance on " + name);
      if (performance.now() > deadline) throw Error("Stuck on " + name);
      remaining = distance;
      const now = performance.now();
      times.push(now - prev);
      prev = now;
    } while (document.body.dataset.mode === "running");
    times.sort((a, b) => a - b);
    return {
      seen,
      frames: times.length,
      p50: times[times.length >> 1],
      p95: times[Math.floor(times.length * 0.95)],
    };
  });
  await page.keyboard.up("ArrowUp");
  const legs = [
    "Mass Ave",
    "Memorial Drive",
    "Gerry’s Landing Road",
    "Fresh Pond Parkway",
    "Concord Avenue",
    "Garden Street",
    "Mass Ave · Harvard Square",
    "Brattle Street",
    "Mount Auburn Street",
    "Mass Ave",
  ];
  // The last and first legs are both labelled Mass Ave across the line.
  assert.deepEqual(lap.seen, triple ? [...legs, ...legs.slice(1), ...legs.slice(1)] : legs);
  assert.equal(await page.getAttribute("body", "data-mode"), "finished");
  assert.match(await page.textContent("#intro"), /New best/);
  const best = await page.textContent("#best");
  assert.match(best, /Best time/);
  console.log("Complete Charles Circuit", JSON.stringify(lap));
  await page.click("#start");
  await page.waitForSelector("body[data-mode=running]", { state: "attached" });
  await page.click("#pause");
  await page.click("#again");
  await page.waitForSelector("body[data-mode=running]", { state: "attached" });
  assert.equal(await page.textContent("#street"), "Mass Ave");
  await page.reload();
  await page.locator("#start:enabled").waitFor();
  if (triple) {
    assert.notEqual(await page.textContent("#best"), best);
    await page.click("#triple");
  }
  assert.equal(await page.textContent("#best"), best);
  console.log("Cameras, pause, boost, restart and personal best passed");
}

async function walk(page) {
  await page.goto(new URL("walk.html?light=day#massave=prospect", base).href);
  await page.waitForSelector("#cover", { state: "hidden" });
  const settings = async () => {
    if (!(await page.isVisible("#activity"))) await page.click("#placeSettings summary");
  };
  const close = async () => {
    if (await page.isVisible("#activity")) await page.click("#placeSettings summary");
  };
  const canvas = page.locator("#scene");
  const shot = () => canvas.screenshot({ animations: "disabled" });
  const turn = async (on) => {
    await settings();
    await page.locator("#activity").setChecked(on);
    await close();
    await page.waitForTimeout(400);
  };
  await settings();
  assert.equal(await page.isChecked("#activity"), true);
  await close();
  async function motion(expected) {
    const before = await shot();
    await page.waitForTimeout(660);
    assert.equal(!(await shot()).equals(before), expected, "Idle street motion");
  }
  await motion(true);
  await turn(false);
  await motion(false);
  await turn(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(360);
  await motion(false);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await motion(true);
  if (phone) await settings();
  await page.click("#raw");
  await page.waitForSelector("#raw.on");
  await settings();
  assert.equal(await page.isDisabled("#activity"), true);
  await close();
  await page.waitForTimeout(400);
  await motion(false);
  if (phone) await settings();
  await page.click("#art");
  await page.waitForSelector("#art.on");
  await close();
  await page.click("#roof");
  await page.waitForSelector("#roof.on");
  await page.waitForTimeout(450);
  await motion(false);
  await page.click("#street");
  await page.waitForSelector("#street.on");
  for (const light of ["morning", "golden", "autumn", "blueHourEmber", "rain", "springAfterRain", "day"]) {
    await page.click("#light");
    await page.click('#lightMenu [data-value="' + light + '"]');
    assert.equal(await page.getAttribute("#lightPicker", "data-value"), light);
    await page.waitForTimeout(200);
  }
  await settings();
  await page.click("#networkShow");
  await page.waitForSelector("#networkPanel");
  await page.click("#networkClose");
  await page.waitForSelector("#networkPanel", { state: "hidden" });
  await page.keyboard.down("w");
  await page.waitForTimeout(750);
  await page.keyboard.up("w");
  await page.setViewportSize(phone ? { width: 852, height: 393 } : { width: 1536, height: 950 });
  await page.waitForTimeout(450);
  await page.setViewportSize(phone ? { width: 393, height: 852 } : { width: 1160, height: 710 });
  await motion(true);
  console.log("Activity, reduced motion, Geometry, roof, seven lights, network, navigation and resize passed");
}

async function main() {
  const browser = useWebKit
    ? await webkit.launch()
    : await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--mute-audio"] });
  const errors = [];
  try {
    if (process.env.ONLY) assert.ok(["race", "walk"].includes(process.env.ONLY));
    for (const check of [walk, race]) {
      if (process.env.ONLY && process.env.ONLY !== check.name) continue;
      const page = await browser.newPage(
        phone
          ? { viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }
          : { viewport: { width: 1280, height: 760 } },
      );
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(0, 500));
      });
      page.on("response", (r) => {
        if (r.status() >= 400) errors.push(r.status() + " " + r.url());
      });
      await page.addInitScript(() =>
        document.addEventListener("webglcontextlost", () => console.error("WebGL context lost"), true),
      );
      try {
        await check(page);
      } finally {
        await page.close();
        assert.deepEqual(errors, []);
      }
    }
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
