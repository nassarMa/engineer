// Browser pass over the gallery site: the first wall and the six rooms at
// phone and desktop sizes, hover on a canvas, the painting page and its
// turntable, the selection flow end to end, reduced motion, and console /
// network error capture.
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

async function run(name, viewport, fn, contextOptions = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, ...contextOptions });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") problems.push(`[${name}] console: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`[${name}] pageerror: ${e.message}`));
  page.on("response", (r) => { if (r.status() >= 400) problems.push(`[${name}] ${r.status()} ${r.url()}`); });
  const shot = async (label) => {
    const file = path.join(out, `${name}-${label}.png`);
    await page.screenshot({ path: file });
    shots.push(file);
  };
  const noOverflow = async (label) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (overflow > 0) problems.push(`[${name}] ${label}: horizontal overflow ${overflow}px`);
  };
  try { await fn(page, shot, noOverflow); } catch (e) { problems.push(`[${name}] ${e.message}`); }
  await ctx.close();
}

const desktop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };

for (const [name, vp] of [["desktop", desktop], ["phone", phone]]) {
  await run(`home-${name}`, vp, async (page, shot, noOverflow) => {
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    await shot("00-entrance");
    await page.waitForTimeout(2600);
    await shot("01-first-wall");
    if (!(await page.locator(".stage canvas").count())) problems.push(`[home-${name}] no 3D canvas`);
    // Scroll positions in viewport heights: the first wall is 1, each room 1.7.
    const stops = [["02-to-room-1", 0.5], ["03-room-1", 1.25], ["04-between-rooms", 2.2], ["05-room-2", 2.95], ["06-room-3", 4.65], ["07-room-4", 6.35], ["08-room-5", 8.05], ["09-room-6", 9.75]];
    for (const [label, v] of stops) {
      await page.evaluate((y) => scrollTo(0, y), v * vp.height);
      await page.waitForTimeout(1300);
      await shot(label);
    }
    // The room label and the nav take the room's colours.
    const navColour = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--nav-fg").trim());
    if (navColour !== "#1f1e24") problems.push(`[home-${name}] nav colour in room 6 is "${navColour}"`);
    for (const id of ["wall-title", "buying", "about"]) {
      await page.evaluate((i) => document.getElementById(i).scrollIntoView(), id);
      await page.waitForTimeout(900);
      await shot(`10-${id}`);
    }
    await noOverflow("home");
  });
}

await run("hover", desktop, async (page, shot) => {
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  await page.evaluate((y) => scrollTo(0, y), 1.25 * 900);
  await page.waitForTimeout(1200);
  await page.mouse.move(1000, 470, { steps: 8 });
  await page.waitForTimeout(700);
  await shot("canvas-hover");
  if (!(await page.locator(".cursor-tag.is-on").count())) problems.push("[hover] the View tag did not appear over the canvas");
  await page.mouse.click(1000, 470);
  await page.waitForURL("**/works/shore-runner", { timeout: 8000 });
});

await run("works", desktop, async (page, shot, noOverflow) => {
  await page.goto(base + "/works", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await shot("wall");
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  await shot("price-list");
  await noOverflow("works");
});

await run("flow", desktop, async (page, shot) => {
  await page.goto(base + "/works/shore-runner", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await shot("painting-top");
  if (!(await page.locator("[data-turntable] canvas").count())) problems.push("[flow] no turntable canvas");
  await page.mouse.move(380, 470); await page.mouse.down(); await page.mouse.move(640, 440, { steps: 12 }); await page.waitForTimeout(250);
  await shot("painting-turned");
  await page.mouse.up();
  await page.getByRole("button", { name: "Add to selection" }).click();
  await page.waitForTimeout(400);
  await shot("painting-added");
  if (!(await page.getByRole("button", { name: "In your selection" }).count())) problems.push("[flow] button did not change to 'In your selection'");
  await page.evaluate(() => scrollTo(0, innerHeight * 0.95)); await page.waitForTimeout(700); await shot("painting-on-your-wall");
  await page.evaluate(() => scrollTo(0, innerHeight * 1.9)); await page.waitForTimeout(700); await shot("painting-look-closer");
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(700); await shot("painting-next-rooms");

  await page.goto(base + "/works/held-together", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await shot("painting-portrait");
  await page.getByRole("button", { name: "Add to selection" }).click();
  await page.goto(base + "/selection", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.getByRole("link", { name: "Send request on WhatsApp" }).click();
  await page.waitForTimeout(300);
  await shot("selection-errors");
  const errs = await page.locator(".field-error").count();
  if (errs !== 3) problems.push(`[flow] expected 3 validation errors, got ${errs}`);
  await page.getByLabel("Name").fill("Dana Levi");
  await page.getByLabel("Phone").fill("050-000-0000");
  await page.getByLabel("City").fill("Haifa");
  await page.getByLabel(/Note/).fill("Weekend delivery please");
  if (await page.locator(".field-error").count()) problems.push("[flow] errors stayed after the fields were filled");
  await page.locator("details summary").click();
  await page.waitForTimeout(400);
  await shot("selection-filled");
  const href = await page.locator("a[data-send]").getAttribute("href");
  const text = decodeURIComponent(new URL(href).searchParams.get("text"));
  if (!href.startsWith("https://wa.me/")) problems.push("[flow] not a wa.me link");
  for (const part of ["Shore Runner", "Held Together", "Total: ", "5,000", "Dana Levi", "Haifa"]) {
    if (!text.includes(part)) problems.push(`[flow] message is missing "${part}"`);
  }
  fs.writeFileSync(path.join(out, "message.txt"), text);
  await page.getByRole("button", { name: "Remove Held Together" }).click();
  await page.waitForTimeout(300);
  if ((await page.locator(".selection-row").count()) !== 1) problems.push("[flow] remove did not leave one painting");
});

await run("painting-phone", phone, async (page, shot, noOverflow) => {
  await page.goto(base + "/works/the-golden-dome", { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  await shot("top");
  await page.evaluate(() => scrollTo(0, innerHeight * 1.1)); await page.waitForTimeout(800); await shot("facts");
  await page.evaluate(() => scrollTo(0, innerHeight * 2.1)); await page.waitForTimeout(800); await shot("on-your-wall");
  await noOverflow("painting");
  await page.goto(base + "/selection", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await shot("selection-empty");
  await noOverflow("selection");
});

await run("reduced-motion", desktop, async (page, shot) => {
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await shot("first-wall");
  const hidden = await page.evaluate(() => getComputedStyle(document.querySelector(".hero-copy")).visibility);
  if (hidden !== "visible") problems.push("[reduced-motion] headline is not visible");
  await page.evaluate(() => scrollTo(0, 2.95 * innerHeight));
  await page.waitForTimeout(900);
  await shot("room-2");
}, { reducedMotion: "reduce" });

await browser.close();
console.log(JSON.stringify({ shots: shots.length, problems }, null, 2));
process.exit(problems.length ? 1 : 0);
