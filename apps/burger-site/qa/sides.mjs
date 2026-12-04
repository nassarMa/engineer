// Screenshot each procedural ingredient from /build/sides as a transparent 1000x600 side view.
import { createRequire } from "node:module";
import { existsSync, mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [base = "http://localhost:3102", out = "./sides"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 1 })).newPage();
page.on("pageerror", (e) => console.log("pageerror", e.message));
await page.goto(base + "/build/sides", { waitUntil: "networkidle", timeout: 180000 });
await page.waitForTimeout(6000);
const ids = await page.$$eval("[data-side]", (els) => els.map((e) => e.getAttribute("data-side")));
for (const id of ids) {
  if (existsSync(`${out}/${id}.png`)) continue;
  const el = page.locator(`[data-side="${id}"] canvas`);
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await el.screenshot({ path: `${out}/${id}.png`, omitBackground: true, timeout: 120000 });
  console.log("captured", id);
}
await browser.close();
