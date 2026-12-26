// Serve the checkout and run with Playwright installed. No mocked city data.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { mkdirSync } = require("node:fs");

async function run(browser, origin, dir) {
  mkdirSync(dir, {recursive:true});
  const p = await browser.newPage({viewport:{width:1120,height:820}});
  p.setDefaultTimeout(30000);
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  p.on("response", res => { if (res.status() >= 400 && res.url().includes("/walk/")) errors.push(res.url()); });
  const shot = async name => {
    await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    assert.ok(await p.locator("#detail").evaluate(e => e.scrollWidth <= e.clientWidth + 1));
    await p.screenshot({path:dir+"/"+name+".jpg",quality:92,type:"jpeg"});
    console.log("Captured",name);
  };
  const card = p.locator("#envelope");
  const click = mode => card.locator('[data-envelope="'+mode+'"]').click();
  const go = async (hash, match) => {
    await p.evaluate(h => {location.hash=h;}, hash);
    await card.getByText(match).first().waitFor();
    console.log("Selected",hash);
  };
  await p.goto(origin+"/walk.html?surfaces=basic#F_756426_2969462~roof~geometry~row-13305",{waitUntil:"domcontentloaded"});
  await p.locator("#cover").waitFor({state:"hidden"});
  console.log("Loaded", browser.version());
  assert.equal(await card.locator("button").innerText(), "Estimate what you could build");
  await click("allowed");
  await card.getByText(/7 stories, 85 ft/).first().waitFor();
  await card.locator("#siteChecks summary").getByText(/Site checks/).waitFor();
  assert.match(await card.innerText(), /100 ft with inclusionary housing/);
  assert.match(await card.innerText(), /884 ft²/);
  assert.match(await card.locator("#siteChecks").textContent(), /36.9 ft/);
  await shot("height");
  await card.locator("#extraHeight").uncheck();
  assert.equal(await card.locator("#conditionalKey").isVisible(), false);
  await shot("base");
  await card.locator("#extraHeight").check();
  await card.locator(".scenario summary").click();
  for (const [name,value] of Object.entries({stories:8,height:82,units:9,residential:10000}))
    await card.locator('[name="'+name+'"]').fill(String(value));
  assert.match(await card.locator("output").innerText(),/corridor height/);
  await card.locator(".scenario").evaluate(e => e.scrollIntoView({block:"center"}));
  assert.match(await card.locator("output").innerText(), /10,000/);
  const units = card.locator('[name="units"]');
  await units.press("ArrowUp");
  assert.equal(await units.inputValue(), "10");
  assert.match(await card.locator("output").innerText(), /10\+ units/);
  await units.press("ArrowDown");
  assert.equal(await units.inputValue(), "9");
  await card.locator("output").evaluate(e => e.scrollIntoView({block:"nearest"}));
  await shot("scenarios");
  await card.locator("#extraHeight").uncheck();
  await click("compare");
  assert.equal(await card.locator(".scenario").evaluate(e => e.open), true);
  assert.equal(await units.inputValue(), "9");
  assert.equal(await card.locator("#extraHeight").isChecked(), false);
  assert.match(await card.locator("output").innerText(), /10,000/);
  assert.match(p.url(), /envelope=compare/);
  await go("F_759007_2961748~roof~geometry~row-7706", /C-2 ·/);
  assert.equal(await units.inputValue(), "");
  await card.locator("#siteChecks summary").click();
  await card.getByText(/Old Cambridge historic/).waitFor();
  assert.match(await card.innerText(),/preservation easement/);
  assert.match(await card.innerText(), /2070/);
  assert.equal(await card.locator("#siteChecks a").first().getAttribute("href"), "lots/#F_759007_2961748");
  await shot("checks");
  await go("F_759260_2966390~roof~geometry~row-11802", /Split parcel/);
  await p.setViewportSize({width:390,height:844});
  await go("F_766939_2960510~roof~geometry~row-6156", /6 stories, 74 ft with inclusionary housing/);
  assert.doesNotMatch(await card.innerText(), /Old Cambridge/);
  assert.equal(await card.locator("#extraHeight").isChecked(), true);
  await shot("phone");
  await card.locator("#extraHeight").uncheck();
  await click("");
  assert.ok(!p.url().includes("envelope="));
  assert.equal(await card.locator("button").innerText(), "Estimate what you could build");
  await click("allowed");
  assert.equal(await card.locator("#extraHeight").isChecked(), true);
  await go("F_762878_2957008~roof~geometry", /Housing is not allowed/);
  assert.equal(await card.locator("#extraHeight").count(), 0);
  await click("");
  assert.deepEqual(errors, []);
  console.log("PASS");
}
module.exports = run;
if (require.main === module) (async () => {
  const browser = await chromium.launch();
  try { await run(browser, process.argv[2] || "http://127.0.0.1:8000", process.argv[3] || "screenshots"); }
  finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
