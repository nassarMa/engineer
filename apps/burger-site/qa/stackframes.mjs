// Real-time frame bursts of the layer stage (DOM, so screenshots are quick): add, remove, crown.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [base = "http://localhost:3101", out = "./stackframes"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await page.goto(base + "/build", { waitUntil: "networkidle" });
await page.waitForTimeout(2500);
const stage = await page.locator(".stack-stage").boundingBox();
const clip = { x: stage.x, y: stage.y, width: stage.width, height: stage.height };
const burst = async (label, n) => {
  const t0 = performance.now();
  const times = [];
  for (let i = 0; i < n; i++) {
    times.push(Math.round(performance.now() - t0));
    await page.screenshot({ path: `${out}/${label}-${String(i).padStart(2, "0")}.png`, clip });
  }
  console.log(label, "ms:", times.join(","));
};
const next = () => page.getByTestId("builder-next").locator("visible=true").first().click();
await next(); await page.waitForTimeout(1500); // sauce
await next(); await burst("patty", 14); await page.waitForTimeout(800); // meat
await page.getByRole("group", { name: /Smashed beef patty/ }).getByLabel("One more").click();
await burst("second-patty", 12); await page.waitForTimeout(600);
await page.locator('[data-layer="patty-1"]').click();
await burst("remove-patty", 12); await page.waitForTimeout(600);
await next(); await page.waitForTimeout(1500); // cheese
await next(); await burst("veg", 18); await page.waitForTimeout(800); // veg
await next(); await burst("crown", 16); // finish
await page.screenshot({ path: `${out}/final-desktop.png` });
await browser.close();
