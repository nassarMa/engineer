import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATALOG, COLOR_GROUP, PRODUCTS, defaultChoices } from "@/lib/catalog";
import { COLOR_IDS, METER_LAYERS, PRINT_END, PRINT_FRAMES, PRINT_START, easeStep, litLayers, loadOrder, printPercent } from "@/lib/media";
import { isArabicText, parseHandoff } from "@/lib/handoff";
import { MAX_QTY, cleanText, lineKey, makeReducer, sanitize, validateLine } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { ALL_TEXT } from "@/lib/i18n";
import { buildOrderMessage, cartItemsTotal, makeRef, validateOrder, whatsappLink, type Customer } from "@/lib/order";
import { fromPrice, lineUnitPrice } from "@/lib/pricing";

const reduce = makeReducer(CATALOG);
const shelf = CATALOG.p06; // U shelf: color + length
const tower = CATALOG.p01;
const sand = { groupId: "color", optionId: "sand" };

describe("catalog", () => {
  it("has integer prices, unique slugs, and a default for every group", () => {
    expect(new Set(PRODUCTS.map((p) => p.slug)).size).toBe(PRODUCTS.length);
    for (const p of PRODUCTS) {
      expect(Number.isInteger(p.basePrice)).toBe(true);
      expect(validateLine(CATALOG, p.id, defaultChoices(p), 1, p.personal?.sample)).toBeNull();
      for (const g of p.optionGroups) for (const o of g.options) expect(Number.isInteger(o.priceDelta)).toBe(true);
    }
  });
});

describe("pricing", () => {
  it("adds option deltas to the base price", () => {
    expect(lineUnitPrice(shelf, [sand, { groupId: "length", optionId: "60" }])).toBe(9900);
    expect(fromPrice(shelf)).toBe(6900);
  });
  it("rejects an option from another product", () => {
    expect(() => lineUnitPrice(tower, [{ groupId: "length", optionId: "60" }])).toThrow();
  });
  it("formats shekels without floats", () => {
    expect(formatMoney(16900, "he")).toContain("169");
    expect(() => formatMoney(1.5, "he")).toThrow();
  });
});

describe("cart reducer", () => {
  it("merges identical choices and splits different ones", () => {
    let cart = reduce({ lines: [] }, { type: "add", productId: "p01", choices: [sand], quantity: 1 });
    cart = reduce(cart, { type: "add", productId: "p01", choices: [sand], quantity: 2 });
    cart = reduce(cart, { type: "add", productId: "p01", choices: [{ groupId: "color", optionId: "black" }], quantity: 1 });
    expect(cart.lines.map((l) => l.quantity)).toEqual([3, 1]);
  });
  it("refuses missing or foreign choices and bad quantities", () => {
    const empty = { lines: [] };
    expect(reduce(empty, { type: "add", productId: "p06", choices: [sand], quantity: 1 })).toBe(empty);
    expect(reduce(empty, { type: "add", productId: "p01", choices: [{ groupId: "color", optionId: "gold" }], quantity: 1 })).toBe(empty);
    expect(reduce(empty, { type: "add", productId: "p01", choices: [sand], quantity: 0 })).toBe(empty);
    expect(reduce(empty, { type: "add", productId: "nope", choices: [], quantity: 1 })).toBe(empty);
  });
  it("keeps quantity within bounds", () => {
    let cart = reduce({ lines: [] }, { type: "add", productId: "p01", choices: [sand], quantity: 19 });
    cart = reduce(cart, { type: "add", productId: "p01", choices: [sand], quantity: 5 });
    expect(cart.lines[0].quantity).toBe(MAX_QTY);
    cart = reduce(cart, { type: "setQty", key: cart.lines[0].key, quantity: -3 });
    expect(cart.lines[0].quantity).toBe(1);
  });
  it("restores a removed line in its place", () => {
    let cart = reduce({ lines: [] }, { type: "add", productId: "p01", choices: [sand], quantity: 1 });
    cart = reduce(cart, { type: "add", productId: "p03", choices: [sand], quantity: 1 });
    const removed = cart.lines[0];
    cart = reduce(cart, { type: "remove", key: removed.key });
    cart = reduce(cart, { type: "restore", line: removed, index: 0 });
    expect(cart.lines.map((l) => l.productId)).toEqual(["p01", "p03"]);
  });
  it("drops stale lines when loading from storage", () => {
    const raw = {
      lines: [
        { productId: "p01", choices: [sand], quantity: 2 },
        { productId: "gone", choices: [], quantity: 1 },
        { productId: "p06", choices: [sand], quantity: 1 },
      ],
    };
    const { cart, dropped } = sanitize(CATALOG, raw);
    expect(dropped).toBe(2);
    expect(cart.lines[0].key).toBe(lineKey("p01", [sand]));
    expect(sanitize(CATALOG, "garbage").cart.lines).toEqual([]);
    const junk = { version: 1, lines: [{ productId: "p02", choices: [null], quantity: 1 }] };
    expect(() => sanitize(CATALOG, junk)).not.toThrow();
  });
});

describe("order", () => {
  const customer: Customer = { name: "  Lina ", phone: "050-123-4567", city: "Haifa", delivery: "ship", note: "" };
  let cart = reduce({ lines: [] }, { type: "add", productId: "p01", choices: [sand], quantity: 1 });
  cart = reduce(cart, { type: "add", productId: "p06", choices: [sand, { groupId: "length", optionId: "45" }], quantity: 2 });

  it("totals are the sum of the lines", () => {
    expect(cartItemsTotal(cart, CATALOG)).toBe(16900 + 2 * 8900);
  });
  it("validates the customer", () => {
    expect(validateOrder(cart, CATALOG, customer)).toEqual([]);
    expect(validateOrder({ lines: [] }, CATALOG, { ...customer, name: "", phone: "12", city: "" })).toEqual([
      "errorEmpty", "errorName", "errorPhone", "errorCity",
    ]);
    expect(validateOrder(cart, CATALOG, { ...customer, delivery: "pickup", city: "" })).toEqual([]);
  });
  it("writes the Hebrew receipt", () => {
    expect(buildOrderMessage(cart, CATALOG, customer, "he", "OL-ABC1")).toMatchSnapshot();
  });
  it("writes the Arabic receipt", () => {
    expect(buildOrderMessage(cart, CATALOG, { ...customer, delivery: "pickup", note: "ببطء" }, "ar", "OL-ABC1")).toMatchSnapshot();
  });
  it("builds a wa.me link only for a real number", () => {
    expect(whatsappLink(undefined, "hi")).toBeNull();
    expect(whatsappLink("123", "hi")).toBeNull();
    expect(whatsappLink("0501234567", "hi")).toBeNull();
    const href = whatsappLink("+972 50-000-0000", "שלום\nOL")!;
    expect(href.startsWith("https://wa.me/972500000000?text=")).toBe(true);
    expect(decodeURIComponent(href.split("text=")[1])).toBe("שלום\nOL");
  });
  it("makes short references", () => {
    expect(makeRef(1_765_000_000_000, 0.5)).toMatch(/^OL-[0-9A-Z]{5}$/);
  });
});

describe("printed names", () => {
  const keychain = CATALOG.p14;
  const choices = defaultChoices(keychain);
  const reducer = makeReducer(CATALOG);

  it("needs a clean name of the right length on personal pieces only", () => {
    expect(validateLine(CATALOG, "p14", choices, 1, "نور")).toBeNull();
    expect(validateLine(CATALOG, "p14", choices, 1, undefined)).toBe("bad-text");
    expect(validateLine(CATALOG, "p14", choices, 1, "  ")).toBe("bad-text");
    expect(validateLine(CATALOG, "p14", choices, 1, " نور")).toBe("bad-text");
    expect(validateLine(CATALOG, "p14", choices, 1, "a".repeat(11))).toBe("bad-text");
    expect(validateLine(CATALOG, "p01", defaultChoices(CATALOG.p01), 1, "Noa")).toBe("bad-text");
    expect(cleanText("  Lina \n Haddad ")).toBe("Lina Haddad");
  });

  it("keeps two names as two lines and prices the pair", () => {
    let cart = reducer({ lines: [] }, { type: "add", productId: "p14", choices, quantity: 1, text: "نور" });
    cart = reducer(cart, { type: "add", productId: "p14", choices, quantity: 1, text: "ليا" });
    cart = reducer(cart, { type: "add", productId: "p14", choices, quantity: 1, text: "نور" });
    expect(cart.lines.map((l) => [l.text, l.quantity])).toEqual([["نور", 2], ["ليا", 1]]);
    const pair = [choices[0], { groupId: "pack", optionId: "pair" }];
    expect(lineUnitPrice(keychain, pair)).toBe(5900);
  });

  it("puts the name in the order message and survives a reload", () => {
    const cart = reducer({ lines: [] }, { type: "add", productId: "p15", choices: defaultChoices(CATALOG.p15), quantity: 1, text: "Lina" });
    expect(sanitize(CATALOG, JSON.parse(JSON.stringify(cart))).cart).toEqual(cart);
    const msg = buildOrderMessage(cart, CATALOG, { name: "A", phone: "0501234567", city: "", delivery: "pickup", note: "" }, "he", "OL-1");
    expect(msg).toContain("שם: Lina");
  });
});

describe("print hero frames", () => {
  it("loads every frame exactly once, first and last first", () => {
    const order = loadOrder();
    expect(order.slice(0, 2)).toEqual([0, PRINT_FRAMES - 1]);
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: PRINT_FRAMES }, (_, i) => i));
  });

  it("reads 0% before the print and 100% after it", () => {
    expect(printPercent(0)).toBe(0);
    expect(printPercent(PRINT_START)).toBe(0);
    expect(printPercent((PRINT_START + PRINT_END) / 2)).toBe(50);
    expect(printPercent(PRINT_END)).toBe(100);
    expect(printPercent(PRINT_FRAMES - 1)).toBe(100);
  });

  it("lights the meter's layers in step with the print", () => {
    expect(litLayers(0)).toBe(0);
    expect(litLayers(4)).toBe(0);
    expect(litLayers(5)).toBe(1);
    expect(litLayers(50)).toBe(METER_LAYERS / 2);
    expect(litLayers(100)).toBe(METER_LAYERS);
    expect(litLayers(140)).toBe(METER_LAYERS);
  });

  it("eases toward the scroll position without overshooting", () => {
    expect(easeStep(0)).toBe(0);
    expect(easeStep(-5)).toBe(0);
    expect(easeStep(16)).toBeGreaterThan(0.1);
    expect(easeStep(16)).toBeLessThan(0.2);
    expect(easeStep(10_000)).toBeLessThanOrEqual(1);
    // Two short steps cover the same distance as one long one, so the motion does not depend on the frame rate.
    const two = 1 - (1 - easeStep(8)) * (1 - easeStep(8));
    expect(two).toBeCloseTo(easeStep(16), 10);
  });

  it("has a render for every product in every catalog colour", () => {
    const ids = COLOR_GROUP.options.map((o) => o.id);
    expect(ids).toEqual(COLOR_IDS);
    const files = new Set(readdirSync("public/renders"));
    const missing = PRODUCTS.flatMap((p) => COLOR_IDS.map((c) => `${p.slug}-${c}.webp`)).filter((f) => !files.has(f));
    expect(missing).toEqual([]);
    expect(readdirSync("public/print").filter((f) => f.endsWith(".webp"))).toHaveLength(PRINT_FRAMES);
  });
});

describe("home to product hand-off", () => {
  it("keeps a valid colour and name for the same product only", () => {
    const raw = JSON.stringify({ slug: "name-keychain", color: "black", text: "Lina" });
    expect(parseHandoff(raw, "name-keychain")).toEqual({ slug: "name-keychain", color: "black", text: "Lina" });
    expect(parseHandoff(raw, "book-tower")).toBeNull();
  });

  it("drops what it cannot trust", () => {
    expect(parseHandoff(null, "x")).toBeNull();
    expect(parseHandoff("{not json", "x")).toBeNull();
    expect(parseHandoff(JSON.stringify({ slug: "x", color: "pink", text: "   " }), "x")).toEqual({ slug: "x" });
    expect(parseHandoff(JSON.stringify({ slug: "x", text: "a".repeat(100) }), "x")?.text).toHaveLength(40);
  });

  it("tells Arabic names from Hebrew and Latin ones", () => {
    expect(isArabicText("سلمى")).toBe(true);
    expect(isArabicText("נועה")).toBe(false);
    expect(isArabicText("Lina")).toBe(false);
  });
});

describe("site copy", () => {
  it("names no region: the studio is not described as printing in the Galilee", () => {
    expect(ALL_TEXT.filter((s) => /גליל|الجليل/.test(s))).toEqual([]);
  });
});
