// Check in a real browser that a drawing that can't load never claims to be on screen.
// Run `node viewer/check-permit-failure.mjs` after street_build.py. It needs Chrome and no packages.
// Set CHROME to the browser's path if it isn't in a usual place.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname, "..");
const browser = [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) => p && existsSync(p));
if (!browser) throw Error("Chrome wasn't found. Set CHROME to its path.");
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp" };
const server = createServer((req, res) => {
  const path = resolve(root, "." + decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!path.startsWith(root + sep) || !existsSync(path) || !statSync(path).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": types[extname(path)] || "application/octet-stream" });
  createReadStream(path).pipe(res);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const site = "http://127.0.0.1:" + server.address().port + "/walk.html";
const profile = mkdtempSync(join(tmpdir(), "open-cambridge-"));
const chrome = spawn(browser, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + profile, "--no-first-run",
  "--disable-background-networking", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank"], { stdio: "ignore" });
const closed = new Promise((done) => chrome.on("exit", done));
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

async function open(url, blocked) {
  const port = readFileSync(join(profile, "DevToolsActivePort"), "utf8").split("\n")[0];
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
  const socket = new WebSocket(tab.webSocketDebuggerUrl), waiting = new Map();
  await new Promise((done) => (socket.onopen = done));
  let id = 0;
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) waiting.get(m.id)(m.result ?? m.error);
  };
  const send = (method, params = {}) => new Promise((done) => {
    waiting.set(++id, done);
    socket.send(JSON.stringify({ id, method, params }));
  });
  const run = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return result.value;
  };
  await send("Network.enable");
  await send("Page.enable");
  await send("Network.setBlockedURLs", { urls: blocked });
  await send("Emulation.setDeviceMetricsOverride", { width: 1000, height: 700, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url });
  return {
    run,
    unblock: () => send("Network.setBlockedURLs", { urls: [] }),
    close: () => socket.close(),
    // What the card says: the pressed view, and whether it offers a retry.
    async card(want) {
      let seen;
      for (let i = 0; i < 180; i++) {
        seen = await run(`(() => { const on = document.querySelector('.permitSwitch [aria-pressed="true"]');
          return JSON.stringify({ shown: on?.textContent || "", miss: !!document.querySelector(".permitMiss button") }); })()`);
        if (seen === JSON.stringify(want)) return;
        await pause(500);
      }
      assert.deepEqual(JSON.parse(seen), want);
    },
  };
}

const model = "*data/permit-models/1406551.json*", lot = "#F_769180_2959123~roof";
try {
  for (let i = 0; i < 80 && !existsSync(join(profile, "DevToolsActivePort")); i++) await pause(250);
  for (const [name, query] of [["New construction", "?construction=1"], ["one permit", "?permit=1406551"]]) {
    const page = await open(site + query + lot, [model]);
    await page.card({ shown: "Today", miss: true });
    await page.run(`document.querySelector(".permitMiss button").click()`);
    await pause(1500);
    await page.card({ shown: "Today", miss: true });
    await page.unblock();
    await page.run(`document.querySelector(".permitMiss button").click()`);
    await page.card({ shown: "Planned", miss: false });
    await page.run(`document.querySelector('.permitSwitch [data-permit=""]').click()`);
    await page.card({ shown: "Today", miss: false });
    page.close();
    console.log(`${name}: a blocked drawing keeps Today, and a retry brings the building in.`);
  }
} finally {
  chrome.kill();
  await closed;
  server.close();
  server.closeAllConnections();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
