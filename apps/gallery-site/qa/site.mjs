// Browser pass over the gallery site: screenshots at phone and desktop sizes,
// the hall at several scroll depths, the work page turntable, the collection
// flow end to end, and console / network error capture.
//   node qa/site.mjs [baseUrl] [outDir]
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");

const base = process.argv[2] ?? "http://localhost:3201";
const out = process.argv[3] ?? path.resolve(process.cwd(), "../../../tmp-qa");
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const problems = [];
const shots = [];

async function run(name, viewport, fn) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") problems.push(`[${name}] console: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`[${name}] pageerror: ${e.message}`));
  page.on("response", (r) => { if (r.status() >= 400) problems.push(`[${name}] ${r.status()} ${r.url()}`); });
  const shot = async (label) => {
    const file = path.join(out, `${name}-${label}.png`);
    await page.screenshot({ path: file });
    shots.push(file);
  };
  try { await fn(page, shot); } catch (e) { problems.push(`[${name}] ${e.message}`); }
  await ctx.close();
}

const desktop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };

for (const [name, vp] of [["desktop", desktop], ["phone", phone]]) {
  await run(`home-${name}`, vp, async (page, shot) => {
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    await shot("hero");
    const total = await page.evaluate(() => document.querySelector(".hall").getBoundingClientRect().height - innerHeight);
    for (const [label, frac] of [["work1", 1 / 7 + 0.02], ["work2", 2 / 7 + 0.02], ["walk", 2.6 / 7], ["work6", 6 / 7 + 0.02], ["end", 1]]) {
      await page.evaluate((y) => scrollTo(0, y), total * frac);
      await page.waitForTimeout(1600);
      await shot(label);
    }
    await page.evaluate(() => document.querySelector("#about").scrollIntoView());
    await page.waitForTimeout(1400);
    await shot("about");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 0) problems.push(`[home-${name}] horizontal overflow ${overflow}px`);
  });
}

await run("works", desktop, async (page, shot) => {
  await page.goto(base + "/works", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await page.hover(".work-card >> nth=1");
  await page.mouse.move(700, 400);
  await page.waitForTimeout(300);
  await shot("grid");
});

await run("work-page", desktop, async (page, shot) => {
  await page.goto(base + "/works/shore-runner", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  await shot("turntable");
  // drag to turn
  await page.mouse.move(500, 450); await page.mouse.down(); await page.mouse.move(760, 430, { steps: 12 }); await page.waitForTimeout(200);
  await shot("turned");
  await page.mouse.up();
  await page.getByRole("button", { name: /Acquire this work/ }).click();
  await page.waitForTimeout(500);
  await shot("added");
  const label = await page.getByRole("button", { name: /In your collection/ }).count();
  if (!label) problems.push("[work-page] acquire did not flip to 'In your collection'");
  await page.goto(base + "/works/held-together", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Acquire this work/ }).click();
  await page.goto(base + "/collection", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await shot("collection-empty-form");
  await page.getByRole("link", { name: /Send on WhatsApp/ }).click();
  await page.waitForTimeout(300);
  const errs = await page.locator(".field-error").count();
  if (errs < 3) problems.push(`[collection] expected 3 validation errors, got ${errs}`);
  await page.getByLabel("Name").fill("Dana Levi");
  await page.getByLabel("Phone").fill("050-000-0000");
  await page.getByLabel("City").fill("Haifa");
  await page.getByLabel(/Note/).fill("Weekend delivery please");
  await page.locator("details summary").click();
  await page.waitForTimeout(400);
  await shot("collection-filled");
  const href = await page.locator("a[data-send]").getAttribute("href");
  const text = decodeURIComponent(new URL(href).searchParams.get("text"));
  if (!text.includes("Shore Runner") || !text.includes("Held Together") || !text.includes("Total")) problems.push("[collection] message missing works or total");
  if (!href.startsWith("https://wa.me/")) problems.push("[collection] not a wa.me link");
  fs.writeFileSync(path.join(out, "message.txt"), text);
});

await run("work-phone", phone, async (page, shot) => {
  await page.goto(base + "/works/the-golden-dome", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await shot("top");
  await page.evaluate(() => scrollTo(0, innerHeight * 0.9));
  await page.waitForTimeout(1200);
  await shot("details");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (overflow > 0) problems.push(`[work-phone] horizontal overflow ${overflow}px`);
});

await run("reduced-motion", desktop, async (page, shot) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await shot("hero");
});

await browser.close();
console.log(JSON.stringify({ shots: shots.length, problems }, null, 2));
process.exit(problems.length ? 1 : 0);
