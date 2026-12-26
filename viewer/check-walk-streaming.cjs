// Optional browser regression against the production bundle. Start a local
// server, make playwright-core available and run this file with the site URL.
// The probe uses only Walk's public controls, never injected rendering code.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8000/");
const viewport = { width: 1280, height: 800 };
const samples = [
  ["Norfolk", "4338,-1581"], ["Union", "4422,-3245"], ["Windsor", "4221,-4947"],
  ["Winslow", "-4603,2534"], ["Rindge", "-3901,5288"], ["Magazine", "1951,-4814"],
  ["Hancock", "1117,-3212"],
];

async function open(browser, link, reducedMotion) {
  const page = await browser.newPage({ viewport, reducedMotion });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("response", r => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
  await page.goto(new URL("walk.html?light=day" + link, base).href);
  await page.locator("#cover").waitFor({ state: "hidden" });
  return { page, errors };
}

async function fixedView(browser, street, point) {
  const { page, errors } = await open(browser, "#point=" + point, "reduce");
  try {
    const click = id => page.locator("#nav #" + id).click();
    const settle = async () => {
      await page.waitForFunction(() => !document.querySelector("#scene").hasAttribute("aria-busy"));
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    };
    const capture = async () => {
      await settle();
      const png = await page.screenshot({ clip: { x: 0, y: 120, width: 1280, height: 490 } });
      return png.toString("base64");
    };
    await click("center");
    for (let n = 0; n < 5; n++) await click("next");
    const first = await capture();
    await page.evaluate(() => {
      const canvas = document.querySelector("#scene");
      window.sawBlock = false;
      new MutationObserver(records => { if (records.length) window.sawBlock = true; })
        .observe(canvas, { attributeFilter: ["aria-busy"] });
    });
    await click("next");
    await settle();
    const rebuilt = await page.evaluate(() => window.sawBlock);
    assert.ok(rebuilt, street + " step must cross a loading boundary");
    await click("prev");
    const second = await capture();
    const changed = await page.evaluate(async images => {
      const ctx = new OffscreenCanvas(1280, 490).getContext("2d", { willReadFrequently: true });
      const [a, b] = await Promise.all(images.map(async data => {
        const blob = new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: "image/png" });
        const frame = await createImageBitmap(blob);
        ctx.drawImage(frame, 0, 0);
        frame.close();
        return ctx.getImageData(0, 0, 1280, 490).data;
      }));
      let count = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (Math.abs(a[i] - b[i]) > 32 || Math.abs(a[i+1] - b[i+1]) > 32 ||
            Math.abs(a[i+2] - b[i+2]) > 32) count++;
      }
      return 100 * count / (a.length / 4);
    }, [first, second]);
    assert.deepEqual(errors, []);
    console.log(street, changed.toFixed(2) + "% changed");
    // The seven regressions originally changed 11–34% of the scene in Chrome.
    assert.ok(changed < 8, street + " changed too much at the same camera");
  } finally { await page.close(); }
}

async function timeCentral(browser) {
  const { page, errors } = await open(browser, "&pace=4#street=central", "no-preference");
  try {
    const gaps = await page.evaluate(() => new Promise(done => {
      const button = document.querySelector("#nav #walk");
      const times = [];
      function sample() {
        const t = performance.now();
        times.push(t);
        if (t - times[0] < 18000) return requestAnimationFrame(sample);
        button.click();
        done(times.slice(1).map((v, i) => v - times[i]));
      }
      button.click();
      requestAnimationFrame(sample);
    }));
    assert.deepEqual(errors, []);
    // Report timing rather than failing slower or heavily loaded machines.
    gaps.sort((a, b) => a - b);
    const percentile = p => gaps[Math.ceil(p * gaps.length) - 1].toFixed(1);
    console.log("Central 4×", gaps.length, "intervals, p95", percentile(.95), "ms, p99", percentile(.99),
      "ms,", gaps.filter(n => n > 50 && n <= 100).length, "over 50 through 100 ms,",
      gaps.filter(n => n > 100).length, "over 100 ms, max", gaps.at(-1).toFixed(1), "ms");
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
  try {
    for (const sample of samples) await fixedView(browser, ...sample);
    await timeCentral(browser);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
