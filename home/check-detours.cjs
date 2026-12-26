// Optional browser check. Run from the checkout with playwright-core available
// and the site served locally. Set BROWSER=webkit for Playwright WebKit.
const { chromium, webkit } = require("playwright-core");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:8000/");
const output = process.argv[3];
const engine = process.env.BROWSER === "webkit" ? "webkit" : "chrome";

async function run(browser, phone) {
  const size = phone ? "phone" : "desktop";
  const viewport = phone ? {width:390, height:844} : {width:1340, height:880};
  const page = await browser.newPage({ viewport, hasTouch:phone, isMobile:phone, reducedMotion:"reduce" });
  page.setDefaultTimeout(12500);
  const errors = [];
  const $ = selector => page.locator(selector);
  const visit = path => page.goto(new URL(path, base).href);
  const hit = node => phone ? node.tap() : node.click();
  const click = selector => hit($(selector));
  const text = selector => $(selector).innerText();
  const shot = async name => {
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " horizontal overflow");
    if (output) await page.screenshot({ path:join(output, name + "-" + size + ".png"), fullPage:true });
  };
  await page.route("**/*", route => {
    if (new URL(route.request().url()).origin !== base.origin) {
      errors.push(route.request().url());
      return route.abort();
    }
    return route.continue();
  });
  page.on("pageerror", e => errors.push(e.message));
  page.on("response", r => { if (r.status() >= 400) errors.push(r.url()); });

  await visit("#detours");
  const paths = await $(".outings article .links a:first-child").evaluateAll(nodes => nodes.map(node => node.getAttribute("href")));
  assert.deepEqual(paths, ["circuit.html", "postcards/"]);
  for (const img of await $(".outings .cover img").all()) {
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(el => el.decode());
  }
  await click('.outings a[href="postcards/"]');
  await $("#save:enabled").waitFor();
  const pixels = () => $("#card").evaluate(canvas => canvas.toDataURL("image/jpeg", .1).slice(0, 30000));
  const first = await pixels();
  await hit($("#swatches button").nth(1));
  await $("#save:enabled").waitFor();
  assert.notEqual(await pixels(), first);
  await shot("postcards");
  const download = page.waitForEvent("download");
  await click("#save");
  const png = readFileSync(await (await download).path());
  assert.equal(png.toString("ascii",1,4), "PNG");
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], [2400,1600]);
  await click("#flip");
  await $("#back").waitFor();
  assert.equal(await text("#address"), "42 Brattle St");
  assert.match(await text("#limits"), /1727.*1840/);
  assert.match(await $("#publisher").getAttribute("href"), /^https:\/\/omeka\.cambridgema\.gov\//);
  await shot("story");
  await click("#another");
  assert.equal(await text("#address"), "54 Brattle St");
  await click("#center");
  await $("#save:enabled").waitFor();
  assert.equal(await $("#title").inputValue(), "Brattle St");
  assert.match(await $("#walk").getAttribute("href"), /~row-7667$/);
  await visit("postcards/#district=library");
  await page.waitForFunction(() => document.querySelector("#walk").href.endsWith("#district=library"));
  await click('a[href="#about"]');
  assert.match(page.url(), /#district=library$/);
  await $("#q").fill("MIT");
  await hit($("#results li").first());
  await $("#save:enabled").waitFor();
  assert.equal(await $("#title").inputValue(), "Stata Center");
  assert.equal(new URL(page.url()).hash, "");
  await $("#q").fill("795 Mass Ave");
  await $("#q").press("Enter");
  await $("#save:enabled").waitFor();
  assert.equal(await $("#title").inputValue(), "Massachusetts Ave");
  assert.match(await $("#walk").getAttribute("href"), /F_762736_2959059~row-5030$/);
  await click("#right");
  await click("#in");
  await click("#reset");
  await $("#save:enabled").waitFor();
  await $("#card").press("ArrowRight");
  await $("#save:enabled").waitFor();
  console.log(engine, size, "postcards passed");

  await visit("#records");
  assert.deepEqual(await $("#records article").evaluateAll(cards => cards.map(card => card.id)),
    ["street-atlas", "trees", "traffic", "trains"]);
  assert.equal(await $("#development, main a[href^='housing/']").count(), 0);
  assert.equal(await $(".catalog article:not(:has(.byline a))").count(), 0);
  await click('#trees a[href="trees/"]');
  await $("#query:enabled").waitFor();
  await page.waitForFunction(() => document.getElementById("total").textContent.includes("31,355"));
  await shot("trees");
  await visit("trees/#label=Ginkgo");
  await page.waitForFunction(() => document.getElementById("total").textContent.includes("455"));
  await visit("trees/#date=2026-12-25&row=4565");
  await $("#detail").waitFor();
  assert.match(await text("#detail"), /Maple/);
  await shot("maple");
  console.log(engine, size, "trees passed");
  await page.close();
  assert.deepEqual(errors, []);
}

(async () => {
  assert(["127.0.0.1","localhost","[::1]"].includes(base.hostname) ||
    base.href === "https://burhanazeem.github.io/open-cambridge/");
  const browser = engine === "chrome" ? await chromium.launch({channel:"chrome"}) : await webkit.launch();
  try {
    await run(browser, false);
    await run(browser, true);
  } finally { await browser.close(); }
})().catch(e => { console.error(e);process.exitCode = 1; });
