// Optional refresh of the two small homepage illustrations, using Chrome,
// playwright-core and cwebp with a local copy of the site.
const { chromium } = require("playwright-core");
const { execFileSync } = require("node:child_process");
const { join } = require("node:path");

async function capture() {
  const base = new URL(process.argv[2] || "http://127.0.0.1:8000/");
  if (!["127.0.0.1", "localhost", "[::1]"].includes(base.hostname)) throw Error("Use a local checkout");
  const browser = await chromium.launch({channel: "chrome"});
  const save = (file, image) => execFileSync("cwebp",
    ["-resize", "624", "416", "-quiet", "-q", "83", "-o", join(__dirname, file + ".webp"), "--", "-"], { input: image });
  try {
    const page = await browser.newPage({ viewport: { width: 1340, height: 820 }, reducedMotion: "reduce" });
    const open = async path => {
      await page.goto(new URL(path, base).href);
      await page.evaluate(() => document.fonts.ready);
    };
    await open("postcards/");
    await page.waitForSelector("#save:enabled");
    await page.locator("#swatches button").nth(1).click();
    await page.waitForSelector("#save:enabled");
    save("print", await page.locator("#card").screenshot());
    await open("trees/#date=2026-12-25&row=4565");
    await page.locator("#detail").waitFor();
    await page.waitForTimeout(480);
    save("maple", await page.screenshot({clip:{x:515,y:209,width:720,height:480}}));
  } finally { await browser.close(); }
}
capture().catch(e => { console.error(e); process.exitCode = 1; });
