// Optional end-to-end test. Requires playwright-core and local Chrome.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const fs = require('node:fs');
(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:940},acceptDownloads:true});
    page.setDefaultTimeout(9000);
    const url = process.env.URL || pathToFileURL(resolve(process.argv[2] || 'capacity/index.html')).href;
    const problems=[];
    page.on('pageerror', e=>problems.push(String(e)));
    if (url.startsWith('file:')) await page.route(/^https?:/, r=>{problems.push(r.request().url());r.abort()});
    const at = s=>page.locator(s);
    const report = ()=>at('#report').innerText();
    const search = async q=>{
      await at('#query').fill(q);
      await at('#query').press('Enter');
    };
    const download = async () => {
      const done = page.waitForEvent('download');
      await at('#csv').click();
      return fs.readFileSync(await (await done).path(),'utf8').split('\r\n');
    };
    await page.goto(url);
    await at('#include').waitFor();
    assert.match(await report(), /5,533 of 12,920/);
    assert.match(await report(), /56,491/);
    await at('input[value=more]').check();
    assert.match(await report(), /75,314/);
    await at('#include').check();
    await at('#large').check();
    assert.match(await report(), /8,973 of 12,920/);
    assert.match(await report(), /140,897/);
    await at('#reset').click();
    await search('2336 Mass Avenue');
    assert.match(await report(), /100 ft\n38 homes/);
    await at('[data-pick="1"]').click();
    assert.match(await report(), /Modeled\n38/);
    assert.match(page.url(), /plan=1/);
    const csv=await download();
    assert.equal(csv.length,12921);
    const row=csv.find(x=>x.includes('F_756426_2969462'));
    assert.match(row, /"0","38","38"/);
    assert.match(row, /plan=1#F_756426_2969462/);
    await page.reload();
    await at('.tiers').waitFor();
    assert.match(await report(), /Modeled\n38/);
    await at('[data-pick="2"]').click();
    assert.match(await report(), /Modeled\n45/);
    assert.match(await report(), /1,697 ft²/);
    await at('#size').press('End');
    assert.match(await report(), /Modeled\n27/);
    await at('#efficiency').press('Home');
    assert.match(await report(), /Modeled\n22/);
    assert.match(await at('.refs a').first().getAttribute('href'), /walk\.html\?envelope=compare#F_756426_2969462/);
    await at('#reset').click();
    await search('112 Berkshire Street');
    assert.match(await report(), /Modeled\n16/);
    await at('#query').fill('648 Cambridge St');
    await at('#query').press('ArrowDown');
    await at('#query').press('Enter');
    assert.match(await report(), /split or incomplete/);
    await page.goBack();
    await page.waitForFunction(()=>document.querySelector('#report h2')?.textContent.includes('Berkshire'));
    await at('[data-go=back]').click();
    await at('#zone').selectOption('MAS-12');
    const filtered=await download();
    assert.ok(filtered.length>25 && filtered.length<12921);
    await at('#list').click();
    await at('#next').click();
    assert.match(await at('#page').textContent(), /^26–/);
    await at('#prev').click();
    await at('#rows button').first().click();
    assert.ok(await at('#map').isVisible());
    await at('#method').click();
    assert.ok(await at('#guide').isVisible());
    await page.keyboard.press('Escape');
    for (const width of [320,390,768,910,1420]) {
      await page.setViewportSize({width,height:860});
      await search('2336 Mass Ave');
      await at('[data-pick="2"]').click();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1 &&
        ['#report','#options','#explore'].every(k=>{
          const el=document.querySelector(k);
          return el.scrollWidth<=el.clientWidth+1;
        })), 'Overflow at '+width);
      await at('[data-go=back]').click();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    }
    assert.deepEqual(problems,[]);
    console.log('Passed district, tier, assumption, search, map, history, CSV, phone and desktop checks.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
