// Uses Circle to Fix on a real bug in one of my own projects (Auto Rally's title screen on a 320px phone).
//   node tests/real-bug.cjs before https://auto-rally.vercel.app/
//   node tests/real-bug.cjs after  http://localhost:4176/
// Saves tests/real-bug/<label>.png (page with the mark), <label>.prompt.md and <label>.clean.png (page alone).
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const os = require("os");

const [label, url] = process.argv.slice(2);
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "tests", "real-bug");
fs.mkdirSync(OUT, { recursive: true });

const EXT = fs.mkdtempSync(path.join(os.tmpdir(), "ctf-ext-"));
fs.cpSync(path.join(ROOT, "extension"), EXT, { recursive: true });
const man = JSON.parse(fs.readFileSync(path.join(EXT, "manifest.json")));
man.host_permissions = ["<all_urls>"];
fs.writeFileSync(path.join(EXT, "manifest.json"), JSON.stringify(man, null, 2));
fs.appendFileSync(path.join(EXT, "background.js"), `
self.__ask = async (prefix, what) => {
  const [tab] = (await chrome.tabs.query({})).filter((t) => t.url && t.url.startsWith(prefix));
  const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, args: [what], func: async (what) => {
    const a = window.__circleToFix;
    if (what === "copy") { await a.copy(); return true; }
    if (what === "prompt") return a.lastPrompt;
  } });
  return result;
};`);

(async () => {
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(), "ctf-prof-")), {
    headless: true, channel: "chromium", ignoreHTTPSErrors: true, acceptDownloads: true,
    viewport: { width: 320, height: 640 }, deviceScaleFactor: 2,
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  let [sw] = ctx.serviceWorkers();
  if (!sw) sw = await ctx.waitForEvent("serviceworker");
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('[data-testid="best-chip"]'), null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(OUT, `${label}.clean.png`) });

  const chip = await page.locator('[data-testid="best-chip"]').boundingBox();
  await sw.evaluate(async (u) => self.__start((await chrome.tabs.query({})).find((t) => t.url && t.url.startsWith(u))), url.slice(0, 25));
  await page.waitForTimeout(400);
  // circle the best-time chip, which is where the eye goes
  // the chip runs off the screen (that's the bug), so circle the part you can see
  const left = Math.max(6, chip.x), right = Math.min(314, chip.x + chip.width);
  const cx = (left + right) / 2, cy = chip.y + chip.height / 2, rx = (right - left) / 2, ry = chip.height / 2 + 10;
  await page.mouse.move(cx + rx, cy);
  await page.mouse.down();
  for (let a = 0; a <= 2 * Math.PI + 0.3; a += 0.2) await page.mouse.move(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
  await page.mouse.up();
  await page.waitForTimeout(300);
  await page.keyboard.type("On a small phone this row runs off both sides: Garage is cut on the left and the best time on the right.");
  await page.screenshot({ path: path.join(OUT, `${label}.png`) });
  await sw.evaluate(([u, w]) => self.__ask(u, w), [url.slice(0, 25), "copy"]);
  await page.waitForTimeout(1200);
  const prompt = await sw.evaluate(([u, w]) => self.__ask(u, w), [url.slice(0, 25), "prompt"]);
  fs.writeFileSync(path.join(OUT, `${label}.prompt.md`), prompt);
  console.log(prompt);
  await ctx.close();
})();
