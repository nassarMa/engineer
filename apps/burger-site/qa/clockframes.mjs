// Deterministic motion frames: pause the page clock, click, advance in fixed steps, screenshot each step.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [base = "http://localhost:3101", out = "./clockframes"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 720, height: 520 }, deviceScaleFactor: 1 });
await page.clock.install();
await page.goto(base + "/build", { waitUntil: "networkidle" });
await page.waitForTimeout(3000);
const canvas = page.locator("canvas").first();
const next = () => page.getByTestId("builder-next").locator("visible=true").first().click();
await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 60000);
const seq = async (label, action, times) => {
  await action();
  let t = 0;
  for (const ms of times) {
    await page.clock.runFor(ms - t);
    t = ms;
    await canvas.screenshot({ path: `${out}/${label}-${String(ms).padStart(4, "0")}.png` });
    console.log(`${label} @${ms}ms`);
  }
  await page.clock.runFor(2500);
};
await next(); await page.clock.runFor(3000);
await seq("patty", next, [0, 150, 300, 450, 550, 650, 750, 900, 1100, 1400, 1800, 2400]);
for (let i = 0; i < 2; i++) { await next(); await page.clock.runFor(3000); }
await seq("remove-tomato", () => page.getByRole("switch", { name: "Tomato" }).click(), [0, 100, 200, 300, 400, 500, 650, 800, 1000, 1300]);
await seq("readd-tomato", () => page.getByRole("switch", { name: "Tomato" }).click(), [0, 200, 400, 550, 700, 850, 1000, 1300, 1800]);
await browser.close();
