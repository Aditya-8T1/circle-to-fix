// Loads the extension into Chromium and uses it on five real websites plus one quiet local page.
// For each site it draws a mark with the real mouse, types a note, copies the prompt and saves:
//   tests/results/<site>.png       the page with the mark and the outline of the element it found
//   tests/results/<site>.prompt.md the prompt exactly as copied
//   tests/results/<site>.shot.png  the screenshot that went with it
// The test build only adds host access so the test can start drawing without a key press.
//   node tests/sites.cjs
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const os = require("os");
const http = require("http");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "tests", "results");
fs.mkdirSync(OUT, { recursive: true });

// test copy of the extension
const EXT = fs.mkdtempSync(path.join(os.tmpdir(), "ctf-ext-"));
fs.cpSync(path.join(ROOT, "extension"), EXT, { recursive: true });
const man = JSON.parse(fs.readFileSync(path.join(EXT, "manifest.json")));
man.host_permissions = ["<all_urls>"];
fs.writeFileSync(path.join(EXT, "manifest.json"), JSON.stringify(man, null, 2));
// test-only helper: reach the drawing layer, which lives in the extension's isolated world
fs.appendFileSync(path.join(EXT, "background.js"), `
self.__ask = async (prefix, what) => {
  const [tab] = (await chrome.tabs.query({})).filter((t) => t.url && t.url.startsWith(prefix));
  const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, args: [what], func: async (what) => {
    const a = window.__circleToFix;
    if (what === "mark") { const m = a.marks[0]; return { label: m.info && m.info.label, html: m.el && m.el.outerHTML.slice(0, 60), note: m.note }; }
    if (what === "copy") { await a.copy(); return true; }
    if (what === "prompt") return { prompt: a.lastPrompt, shot: a.lastShot };
  } });
  return result;
};`);

const SITES = [
  { name: "react-dev", url: "https://react.dev/learn", target: "main h1", tool: "circle", note: "Heading needs more space above it" },
  { name: "github", url: "https://github.com/microsoft/playwright", target: "strong[itemprop='name'] a, #repo-title-component a", tool: "box", note: "Repo name should be bigger than the owner name" },
  { name: "hackernews", url: "https://news.ycombinator.com/", target: ".pagetop b.hnname a", tool: "arrow", note: "Logo link is hard to see on the orange bar" },
  { name: "mdn", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/overflow", target: "main h1", tool: "circle", note: "Heading wraps badly on narrow screens" },
  { name: "bill-book", url: "https://bill-book-jade.vercel.app/", target: "text=Try with a sample shop", tool: "circle", note: "This button's label is cut off on small phones", phone: true },
];

const quiet = http.createServer((req, res) => {
  res.writeHead(200, { "content-type": "text/html" });
  res.end(`<!doctype html><title>Pricing</title><style>body{font:16px system-ui;margin:24px}.cards{display:flex;gap:16px}.card{background:#eef0f4;border-radius:10px;padding:16px;width:150px}.buy{width:60px;white-space:nowrap;border:1px solid #bbb;background:#fff;border-radius:6px;padding:4px 8px}</style>
  <h2>Pricing</h2><div class="cards"><div class="card"><b>₹299</b><br><button class="buy">Buy now today</button></div><div class="card"><b>₹799</b><br><button class="buy">Buy</button></div></div>`);
});

const ask = (sw, url, what) => sw.evaluate(([u, w]) => self.__ask(u, w), [url.slice(0, 30), what]);

(async () => {
  await new Promise((r) => quiet.listen(4321, r));
  SITES.push({ name: "local-quiet-page", url: "http://localhost:4321/", target: ".card .buy", tool: "circle", note: "Text overflows the Buy button on phone", phone: true, quiet: true });

  const dl = fs.mkdtempSync(path.join(os.tmpdir(), "ctf-dl-"));
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ctf-prof-")), {
    headless: true,
    channel: "chromium",
    ignoreHTTPSErrors: true,
    acceptDownloads: true,
    downloadsPath: dl,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  let [sw] = ctx.serviceWorkers();
  if (!sw) sw = await ctx.waitForEvent("serviceworker");
  const results = [];

  for (const site of SITES) {
    const page = await ctx.newPage();
    await page.setViewportSize(site.phone ? { width: 390, height: 760 } : { width: 1280, height: 800 });
    const r = { site: site.name, url: site.url };
    try {
      await page.goto(site.url, { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForTimeout(1500);
      await page.bringToFront();
      const el = page.locator(site.target).first();
      await el.scrollIntoViewIfNeeded({ timeout: 10000 });
      const b = await el.boundingBox();
      const expected = await el.evaluate((n) => n.outerHTML.slice(0, 60));

      const requests = [];
      const listen = (q) => requests.push(q.url());
      page.on("request", listen);

      // start drawing the way the toolbar button does
      await sw.evaluate(async (u) => {
        const [tab] = (await chrome.tabs.query({})).filter((t) => t.url && t.url.startsWith(u));
        await self.__start(tab);
      }, page.url().slice(0, 30));
      await page.waitForTimeout(400);
      const tool = { circle: "c", box: "b", arrow: "a" }[site.tool];
      await page.keyboard.press(tool);

      // draw with the real mouse
      const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      if (site.tool === "circle") {
        const rx = b.width / 2 + 10, ry = b.height / 2 + 8;
        await page.mouse.move(cx + rx, cy);
        await page.mouse.down();
        for (let a = 0; a <= 2 * Math.PI + 0.3; a += 0.2) await page.mouse.move(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
        await page.mouse.up();
      } else if (site.tool === "box") {
        await page.mouse.move(b.x - 4, b.y - 4);
        await page.mouse.down();
        await page.mouse.move(b.x + b.width + 4, b.y + b.height + 4, { steps: 8 });
        await page.mouse.up();
      } else {
        await page.mouse.move(cx + 90, cy + 70);
        await page.mouse.down();
        await page.mouse.move(cx, cy, { steps: 8 });
        await page.mouse.up();
      }
      await page.waitForTimeout(300);
      await page.keyboard.type(site.note);
      await page.screenshot({ path: path.join(OUT, `${site.name}.png`) });

      const picked = await ask(sw, page.url(), "mark");
      await ask(sw, page.url(), "copy");
      await page.waitForTimeout(1500);
      const { prompt, shot } = await ask(sw, page.url(), "prompt");
      page.off("request", listen);

      fs.writeFileSync(path.join(OUT, `${site.name}.prompt.md`), prompt || "");
      if (shot) fs.writeFileSync(path.join(OUT, `${site.name}.shot.png`), Buffer.from(shot.split(",")[1], "base64"));
      Object.assign(r, {
        picked: picked.label,
        rightElement: picked.html === expected,
        noteKept: picked.note === site.note,
        promptHasCode: !!prompt && prompt.includes("```html") && prompt.includes(picked.html.slice(0, 20)),
        promptHasNote: !!prompt && prompt.includes(site.note),
        screenshot: !!shot,
        savedToDownloads: !!prompt && /\nScreenshot: \//.test(prompt),
        requestsDuringUse: site.quiet ? requests.length : "n/a (page traffic)",
      });
    } catch (e) {
      r.error = e.message.split("\n")[0];
      await page.screenshot({ path: path.join(OUT, `${site.name}.error.png`) }).catch(() => {});
    }
    results.push(r);
    console.log(JSON.stringify(r));
    await page.close();
  }

  fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(results, null, 2));
  const files = fs.readdirSync(dl, { recursive: true });
  console.log("files in the downloads folder:", files.length);
  await ctx.close();
  quiet.close();
})();
