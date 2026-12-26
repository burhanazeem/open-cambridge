// Optional browser checks of the built page, using the public controls only.
// NODE_PATH=/path/to/playwright/node_modules node viewer/check-districts.cjs http://127.0.0.1:8000/
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright-core");
const phone = !!process.env.PHONE;
const url = new URL("walk.html?light=day#district=firehouse", process.argv[2] || "http://127.0.0.1:8000/");

async function tour(page) {
  const { districtStops } = await import("./district-stops.mjs");
  const select = page.locator("#districtStops");
  const click = (sel) => page.locator(sel).click({ timeout: 6000 });
  const settle = async () => {
    await page.waitForTimeout(200);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    );
  };
  async function jump(id) {
    await click("#views summary");
    await select.selectOption(id);
    await page.waitForURL((u) => u.hash === "#district=" + id);
    await page.waitForSelector("#street.on");
    await settle();
  }
  await page.goto(url.href);
  await page.waitForSelector("#cover", { state: "hidden" });
  assert.equal(await select.locator("option").count(), districtStops.length + 1);
  assert.ok(await page.isChecked("#districts"));
  assert.ok(await page.isChecked("#terrain"));
  await click("#roof");
  await page.waitForURL(/#district=firehouse~roof$/);
  if (phone) await click("#placeSettings summary");
  await click("#raw");
  await page.waitForURL(/#district=firehouse~roof~geometry$/);
  assert.ok(await page.isDisabled("#districts"));
  await page.reload();
  await page.waitForSelector("#cover", { state: "hidden" });
  assert.ok(await page.isDisabled("#districts"));
  if (phone) await click("#placeSettings summary");
  await click("#art");
  if (await page.locator("#placeSettings[open]").count()) await click("#placeSettings summary");
  await click("#street");
  await settle();
  await click("#placeSettings summary");
  await click("#districts");
  assert.equal(new URL(page.url()).searchParams.get("districts"), "0");
  await click("#placeSettings summary");
  await jump("coffee");
  assert.equal(await page.isChecked("#districts"), false);
  await page.goBack();
  await page.waitForURL(/#district=firehouse$/);
  await page.goForward();
  await page.waitForURL(/#district=coffee$/);
  await click("#placeSettings summary");
  await click("#districts");
  assert.equal(new URL(page.url()).searchParams.get("districts"), null);
  await click("#placeSettings summary");
  for (const stop of districtStops) {
    await jump(stop.id);
    // Intersect visible masonry, glazing or ornament at the middle of
    // the actual camera. A parcel link must name the same source row.
    const { width, height } = page.viewportSize();
    await page.mouse.click(width / 2, height / 2);
    await settle();
    const notes = await page.textContent("#parcel");
    console.log(stop.id, page.url().split("#").pop(), notes.includes("Illustrated façade"));
    assert.ok(notes.includes("Illustrated façade"), stop.id);
    assert.ok(new URL(page.url()).hash.endsWith("~row-" + stop.row), stop.id);
    assert.ok(await page.isVisible("#detail"));
    await click("#close");
  }
  await jump("lunder");
  await page.keyboard.down("w");
  await page.waitForTimeout(870);
  await page.keyboard.up("w");
  await page.setViewportSize(phone ? { width: 852, height: 393 } : { width: 1340, height: 880 });
  await jump("simmons");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

(async () => {
  const browser =
    process.env.BROWSER === "webkit"
      ? await webkit.launch()
      : await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--mute-audio"] });
  const errors = [];
  try {
    const page = await browser.newPage(
      phone
        ? { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
        : { viewport: { width: 1280, height: 800 } },
    );
    page.setDefaultTimeout(13000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" || /context lost|invalid_operation|NaN/.test(m.text())) errors.push(m.text());
    });
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + " " + r.url());
    });
    await tour(page);
  } finally {
    await browser.close();
    assert.deepEqual(errors, []);
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
