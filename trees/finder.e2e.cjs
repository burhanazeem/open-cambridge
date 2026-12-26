// Optional browser smoke test with playwright-core and a local Chrome installation.
const {chromium} = require("playwright-core");
const assert = require("node:assert/strict");
const {join} = require("node:path");
const base = process.argv[2] || "http://127.0.0.1:8000/trees/";
const screenshots = process.argv[3];

async function check(browser,phone) {
  const viewport = phone ? {width:390,height:844} : {width:1440,height:900};
  const page = await browser.newPage({viewport,hasTouch:phone,isMobile:phone});
  page.setDefaultTimeout(6000);
  const errors=[];
  const $ = selector => page.locator(selector);
  page.on("pageerror",error=>errors.push(error.message));
  page.on("response",res=>{if(!res.ok()) errors.push(res.url());});
  await page.route("**/*", route => {
    if(new URL(route.request().url()).origin===new URL(base).origin) return route.continue();
    errors.push(route.request().url());
    return route.abort();
  });
  // Test copying without touching the host clipboard.
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,"clipboard",{value:{writeText:async value=>{window.copied=value;}}});
  });
  const ready = async()=>{
    await page.waitForFunction(()=>!document.querySelector("#query").disabled);
    await page.evaluate(()=>document.fonts.ready);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  };
  await page.goto(base);
  await ready();
  assert.match(await $("#total").innerText(),/31,355 tree records/);
  assert.equal(await $("#label option").count(),70);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width);
  if (screenshots) await page.screenshot({path:join(screenshots,phone?"trees-phone.png":"trees-desktop.png")});

  // Pick the illustrated prompt's Oxford Street maple.
  if (phone) await page.touchscreen.tap(180,390);
  else await page.mouse.click(878,388);
  await $("#detail").waitFor();
  assert.equal(await $("#treeName").innerText(),"Maple");
  assert.equal(await $("#near").innerText(),"Near Oxford St");
  assert.match(await $("#fact").innerText(),/36 tree records within 250 ft, 8 have this label/);
  assert.match(page.url(),/date=2026-12-25&row=4565$/);
  assert.equal(await $("#walk").getAttribute("href"),"../walk.html#point=-1105,2544");
  await $("#share").click();
  assert.equal(await page.evaluate(()=>window.copied),page.url());
  await $("#next").click();
  assert.doesNotMatch(page.url(),/row=4565$/);
  await page.goBack();
  await page.waitForFunction(()=>document.querySelector("#identifier").innerText.includes("4565"));
  await page.reload();
  await ready();
  assert.equal(await $("#near").innerText(),"Near Oxford St");
  await $("#close").click();

  const ginkgo = page.getByRole("button",{name:"Ginkgo, 455 tree records"});
  assert.ok(await ginkgo.isVisible());
  assert.equal(await page.getByRole("button",{name:/Honeylocust/}).isVisible(),!phone);
  if (phone) await ginkgo.tap();
  else await ginkgo.click();
  assert.equal(await $("#total").innerText(),"455 tree records");
  await $("#reset").click();
  await $("#query").fill("garden");
  if (phone) await page.getByRole("option",{name:"Garden St",exact:true}).tap();
  else {await $("#query").press("ArrowDown");await $("#query").press("Enter");}
  assert.equal(await $("#query").inputValue(),"Garden St");
  assert.match(await $("#total").innerText(),/485 tree records/);
  await $("#legend button").first().click();
  assert.match(await $("#total").innerText(),/37 tree records/);
  await $("#random").click();
  assert.equal(await $("#treeName").innerText(),"Maple");
  assert.match(page.url(),/street=Garden\+St&label=Maple&date=2026-12-25&row=/);
  await $("#query").fill("Garden Ct");
  await $("#query").press("Enter");
  assert.match(await $("#total").innerText(),/^0 tree records/);
  assert.ok(await $("#random").isDisabled());
  await $("#reset").click();
  await $("#label").selectOption("Stewartia");
  await $("#next").click();
  assert.match(await $("#fact").innerText(),/only tree/);
  assert.match(page.url(),/row=23805$/);
  await $("#label").selectOption({label:"No label"});
  assert.match(await $("#total").innerText(),/6,172/);
  await $("#next").click();
  assert.match(await $("#fact").innerText(),/blank/);
  await $("#reset").click();
  await $("#about").click();
  assert.equal(await $("#sources li").count(),4);
  assert.equal(await $("#key span").count(),7);
  await page.keyboard.press("Escape");
  await $("#sources").waitFor({state:"hidden"});
  await $("#map").press("+");
  await $("#map").press("ArrowRight");
  await $("#map").press("Enter");
  await $("#detail").waitFor();
  await page.keyboard.press("Escape");
  await $("#legend").waitFor();
  await $("#fit").click();
  await page.goto(base+"?campaign=sample#date=2026-12-25&row=21598&unrelated=123");
  await ready();
  assert.equal(await $("#sharedCount").innerText(),"2 records at this point");
  assert.equal(await $("#atPoint").inputValue(),"21598");
  assert.equal(await $("#treeName").innerText(),"No label");
  await $("#share").click();
  assert.equal(await page.evaluate(()=>window.copied),base+"#date=2026-12-25&row=21598");
  await $("#atPoint").selectOption("21599");
  assert.equal(await $("#treeName").innerText(),"Beech");
  await $("#share").click();
  assert.equal(await page.evaluate(()=>window.copied),base+"#date=2026-12-25&row=21599");
  await $("#map").press("Enter");
  assert.equal(await $("#atPoint").inputValue(),"21598");
  await page.goto(base+"#label=Beech&date=2026-12-25&row=21599");
  await page.waitForFunction(()=>document.querySelector("#shared").hidden);
  assert.equal(await $("#atPoint option").count(),0);
  await $("#map").press("Enter");
  assert.equal(await $("#treeName").innerText(),"Beech");
  await page.goto(base+"#label=Ash&date=2026-12-25&row=24918");
  await page.getByText("4 records at this point",{exact:true}).waitFor();
  assert.equal(await $("#atPoint option").count(),4);
  await $("#atPoint").selectOption("24922");
  assert.match(page.url(),/row=24922$/);
  if (phone) {
    const box=await $("#map").boundingBox();
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  } else await $("#map").press("Enter");
  assert.equal(await $("#atPoint").inputValue(),"24918");
  await page.goto(base+"#label=Stewartia");
  await page.waitForFunction(()=>document.getElementById("total").textContent.startsWith("1 tree"));
  await $("#next").press("Enter");
  await $("#detail").waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement.id),"close");
  await page.goto(base+"#date=2020-01-01&row=4565");
  await page.getByText(/Link unavailable/).waitFor();
  assert.equal(await $("#detail").isVisible(),false);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log((phone?"Phone":"Desktop")+" tree finder passed.");
}

(async()=>{
  const browser=await chromium.launch({channel:"chrome",args:["--disable-gpu"]});
  try {
    await check(browser,false);
    await check(browser,true);
  } finally {await browser.close();}
})().catch(err=>{console.error(err); process.exitCode=1;});
