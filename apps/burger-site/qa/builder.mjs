// Stage E for the guided 3D builder: walk the steps, capture each state, check price, stack and cart.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");

const [base = "http://localhost:3101", out = "./builder-shots"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
const errors = [];
const settle = 1600;

async function run(name, viewport, steps) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: viewport.width < 500 });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`[${name}] ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`[${name}] pageerror ${e.message}`));
  page.on("response", (r) => r.status() >= 400 && errors.push(`[${name}] ${r.status()} ${r.url()}`));
  await page.goto(base + "/build", { waitUntil: "networkidle" });
  await page.waitForTimeout(3500);
  const price = async () => (await page.getByTestId("builder-price").first().innerText()).trim();
  const layers = async () => (await page.getByTestId("stack-list").innerText()).split(", ");
  const next = async () => {
    await page.getByTestId("builder-next").locator("visible=true").first().click();
    await page.waitForTimeout(900);
  };
  const shot = async (label) => {
    await page.waitForTimeout(settle);
    await page.screenshot({ path: `${out}/${name}-${label}.png` });
    console.log(`${name} ${label}: ${await price()} | ${(await layers()).join(",")}`);
  };
  try {
    await steps(page, { shot, next, price, layers });
  } catch (e) {
    errors.push(`[${name}] ${e.message}`);
    await page.screenshot({ path: `${out}/${name}-FAILED.png` }).catch(() => {});
  }
  await ctx.close();
}

await run("desktop", { width: 1440, height: 900 }, async (page, { shot, next, price }) => {
  await shot("01-step-bun");
  await page.getByRole("radio", { name: /Rustic roll/ }).click();
  await shot("02-rustic-chosen");
  await page.getByRole("radio", { name: /Sesame brioche/ }).click();
  await next();
  await shot("03-step-sauce");
  await next();
  await shot("04-step-meat");
  await page.getByRole("group", { name: /Smashed beef patty/ }).getByLabel("One more").click();
  await shot("05-double-patty");
  const stageBox = await page.locator("canvas").first().boundingBox();
  const tile = await page.locator('[data-tile="bacon"]').boundingBox();
  await page.mouse.move(tile.x + tile.width / 2, tile.y + 30);
  await page.mouse.down();
  await page.mouse.move(tile.x + tile.width / 2 - 40, tile.y + 20, { steps: 4 });
  await page.mouse.move(stageBox.x + stageBox.width / 2, stageBox.y + stageBox.height / 2, { steps: 12 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/desktop-06-dragging-bacon.png` });
  await page.mouse.up();
  await shot("07-bacon-dropped");
  await next();
  await shot("08-step-cheese");
  await page.getByRole("group", { name: /American cheese/ }).getByLabel("One more").click();
  await shot("09-extra-cheese");
  await next();
  await shot("10-step-veg");
  await page.getByRole("switch", { name: "Lettuce" }).click();
  await shot("11-no-lettuce");
  await next();
  await shot("12-finish");
  await page.getByRole("button", { name: "Show layers" }).first().click();
  await shot("13-exploded");
  await page.getByRole("button", { name: "Stack it back" }).first().click();
  await shot("13b-reassembled");
  const before = await price();
  await page.getByTestId("builder-add").first().click();
  await page.waitForTimeout(900);
  await page.getByRole("button", { name: /Open cart/ }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/desktop-14-cart.png` });
  const cartText = (await page.locator("dialog[open]").innerText()).replace(/\s+/g, " ");
  console.log("added at:", before, "\ncart:", cartText.slice(0, 220));
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Start over" }).first().click();
  await shot("15-reset");
});

await run("phone", { width: 390, height: 844 }, async (page, { shot, next }) => {
  await shot("01-step-bun");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log("phone horizontal overflow px:", overflow);
  await next();
  await next();
  await shot("02-step-meat");
  await page.getByRole("group", { name: /Smashed beef patty/ }).getByLabel("One more").click();
  await page.getByRole("switch", { name: "Fried egg" }).click();
  await shot("03-double-egg");
  await next();
  await next();
  await shot("04-step-veg");
  await next();
  await shot("05-finish");
});

await run("reduced", { width: 1440, height: 900 }, async (page, { shot, next }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  for (let i = 0; i < 5; i++) await next();
  await shot("01-finish-reduced");
});

await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no console/page/network errors");
