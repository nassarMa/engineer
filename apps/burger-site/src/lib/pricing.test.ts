import { describe, expect, it } from "vitest";
import { catalog, products } from "@/data/menu";
import { cartReducer, lineKey, pruneLines, validateAdd } from "./cart";
import { formatMoney } from "./money";
import { buildOrderMessage, makeReference, validateCustomer } from "./order-message";
import { cartTotals, defaultSelection, describeSelection, unitPrice, validateSelection } from "./pricing";
import type { CartLine } from "./types";
import { messageFromLink, whatsappLink } from "./whatsapp";

const money = { currency: "USD", locale: "en-US" };
const rules = { deliveryFee: 350, freeDeliveryOver: 4000 };
const ember = catalog.get("ember-smash")!;
const classic = catalog.get("the-classic")!;
const fries = catalog.get("fries")!;

describe("catalog data", () => {
  it("has integer prices, unique ids and valid defaults for every product", () => {
    const ids = new Set<string>();
    for (const p of products) {
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      expect(Number.isInteger(p.basePrice)).toBe(true);
      for (const g of p.optionGroups) {
        for (const o of g.options) expect(Number.isInteger(o.priceDelta)).toBe(true);
        if (g.type === "single" && g.required) expect(g.options.filter((o) => o.default).length).toBeLessThanOrEqual(1);
      }
      expect(validateSelection(p, defaultSelection(p))).toEqual([]);
    }
  });
});

describe("pricing", () => {
  it("prices the default Ember Smash at its base price", () => {
    expect(unitPrice(ember, defaultSelection(ember))).toBe(1150);
  });
  it("applies deltas: single patty discount, brioche, bacon, extra cheese", () => {
    const options = [
      { groupId: "patty", optionId: "single" },
      { groupId: "bun", optionId: "brioche" },
      { groupId: "extras", optionId: "bacon" },
      { groupId: "extras", optionId: "extra-cheese" },
    ];
    expect(validateSelection(ember, options)).toEqual([]);
    expect(unitPrice(ember, options)).toBe(1150 - 250 + 50 + 200 + 100);
  });
  it("rejects a missing required group, an unknown option and too many extras", () => {
    expect(validateSelection(classic, [{ groupId: "bun", optionId: "potato" }]).map((e) => e.code)).toContain("missing-required");
    expect(validateSelection(classic, [...defaultSelection(classic), { groupId: "extras", optionId: "truffle" }]).map((e) => e.code)).toContain("unknown-option");
    const tooMany = ["extra-cheese", "bacon", "egg", "jalapeno", "onion-jam"].map((id) => ({ groupId: "extras", optionId: id }));
    expect(validateSelection(classic, [...defaultSelection(classic), ...tooMany])).toEqual([]);
    expect(validateSelection(ember, [...defaultSelection(ember), ...tooMany, { groupId: "remove", optionId: "no-onion" }])).toEqual([]);
  });
  it("describes only non-default choices", () => {
    expect(describeSelection(ember, defaultSelection(ember))).toEqual([]);
    expect(describeSelection(ember, [{ groupId: "patty", optionId: "triple" }, { groupId: "bun", optionId: "potato" }, { groupId: "remove", optionId: "no-onion" }])).toEqual(["Triple", "No onion"]);
  });
  it("computes totals with delivery and the free-delivery threshold", () => {
    const lines: CartLine[] = [
      { key: "a", productId: "ember-smash", options: defaultSelection(ember), quantity: 2 },
      { key: "b", productId: "fries", options: defaultSelection(fries), quantity: 1 },
    ];
    expect(cartTotals(lines, catalog, rules, false)).toEqual({ items: 2700, delivery: 0, total: 2700 });
    expect(cartTotals(lines, catalog, rules, true)).toEqual({ items: 2700, delivery: 350, total: 3050 });
    const big = [{ ...lines[0], quantity: 4 }];
    expect(cartTotals(big, catalog, rules, true)).toEqual({ items: 4600, delivery: 0, total: 4600 });
  });
  it("formats money from integer cents", () => {
    expect(formatMoney(1150, money)).toBe("$11.50");
    expect(formatMoney(5, money)).toBe("$0.05");
  });
});

describe("cart reducer", () => {
  const add = (state = { lines: [] as CartLine[] }, quantity = 1, options = defaultSelection(ember), note?: string) =>
    cartReducer(state, { type: "add", product: ember, options, quantity, note });

  it("merges identical lines regardless of option order and keeps different ones apart", () => {
    const a = [{ groupId: "patty", optionId: "double" }, { groupId: "bun", optionId: "potato" }];
    const b = [...a].reverse();
    expect(lineKey("x", a)).toBe(lineKey("x", b));
    let state = add(undefined, 1, a);
    state = add(state, 2, b);
    expect(state.lines).toHaveLength(1);
    expect(state.lines[0].quantity).toBe(3);
    state = add(state, 1, a, "cut in half");
    expect(state.lines).toHaveLength(2);
  });
  it("clamps quantity and removes at zero", () => {
    let state = add();
    state = cartReducer(state, { type: "setQuantity", key: state.lines[0].key, quantity: 99 });
    expect(state.lines[0].quantity).toBe(20);
    state = cartReducer(state, { type: "setQuantity", key: state.lines[0].key, quantity: 0 });
    expect(state.lines).toHaveLength(0);
  });
  it("validates quantity bounds and note length on add", () => {
    expect(validateAdd(ember, defaultSelection(ember), 0).map((e) => e.code)).toContain("quantity");
    expect(validateAdd(ember, defaultSelection(ember), 1, "x".repeat(200)).map((e) => e.code)).toContain("note-too-long");
  });
  it("prunes lines whose product or options vanished", () => {
    const stale: CartLine[] = [
      { key: "gone", productId: "unicorn-burger", options: [], quantity: 1 },
      { key: "bad", productId: "ember-smash", options: [{ groupId: "patty", optionId: "quad" }], quantity: 1 },
      { key: "ok", productId: "fries", options: defaultSelection(fries), quantity: 50 },
    ];
    const { kept, dropped } = pruneLines(stale, catalog);
    expect(kept.map((l) => l.key)).toEqual(["ok"]);
    expect(kept[0].quantity).toBe(20);
    expect(dropped).toEqual(["unicorn-burger", "The Ember Smash"]);
  });
});

describe("order message", () => {
  const lines: CartLine[] = [
    {
      key: "1",
      productId: "ember-smash",
      options: [{ groupId: "patty", optionId: "triple" }, { groupId: "bun", optionId: "brioche" }, { groupId: "extras", optionId: "bacon" }, { groupId: "remove", optionId: "no-onion" }],
      quantity: 2,
      note: "extra napkins",
    },
    { key: "2", productId: "fries", options: [{ groupId: "size", optionId: "large" }, { groupId: "extras", optionId: "cheese-sauce" }], quantity: 1 },
  ];
  const customer = { name: "Dana", phone: "+1 555 010 0199", fulfilment: "delivery" as const, address: "22 Pine St, 3rd floor" };

  it("writes a complete receipt with recomputed totals", () => {
    const result = buildOrderMessage({ lines, customer, catalog, rules, money, restaurantName: "Ember", reference: "EM-0042", placedAt: "Tue 2 Dec, 19:42" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.message).toBe(
      [
        "New order for Ember",
        "Ref EM-0042 - Tue 2 Dec, 19:42",
        "",
        "2 x The Ember Smash - $35.00",
        "   Triple, Sesame brioche, Smoked bacon, No onion",
        "   ($17.50 each)",
        "   Note: extra napkins",
        "1 x Tallow Fries - $7.00",
        "   Large, Cheese sauce",
        "",
        "Items: $42.00",
        "Delivery: free",
        "Total: $42.00",
        "",
        "Delivery",
        "Name: Dana",
        "Phone: +1 555 010 0199",
        "Address: 22 Pine St, 3rd floor",
      ].join("\n"),
    );
    expect(result.totals.total).toBe(4200);
  });
  it("charges delivery under the threshold", () => {
    const small = [{ key: "f", productId: "fries", options: [{ groupId: "size", optionId: "regular" }], quantity: 1 }];
    const result = buildOrderMessage({ lines: small, customer, catalog, rules, money, restaurantName: "Ember", reference: "EM-0002", placedAt: "now" });
    expect(result.ok && result.message).toContain("Delivery: $3.50\nTotal: $7.50");
  });
  it("refuses an empty cart, a missing address for delivery, and invalid options", () => {
    const empty = buildOrderMessage({ lines: [], customer, catalog, rules, money, restaurantName: "Ember", reference: "EM-0001", placedAt: "now" });
    expect(empty.ok).toBe(false);
    expect(validateCustomer({ ...customer, address: "" })).toHaveLength(1);
    expect(validateCustomer({ ...customer, fulfilment: "pickup", address: "" })).toHaveLength(0);
    const bad = buildOrderMessage({ lines: [{ key: "x", productId: "ember-smash", options: [], quantity: 1 }], customer, catalog, rules, money, restaurantName: "Ember", reference: "EM-0001", placedAt: "now" });
    expect(bad.ok).toBe(false);
  });
  it("round-trips through the wa.me link", () => {
    const href = whatsappLink("+1 (555) 010-0100", "Hello & welcome\nLine 2");
    expect(href.startsWith("https://wa.me/15550100100?text=")).toBe(true);
    expect(messageFromLink(href)).toBe("Hello & welcome\nLine 2");
  });
  it("builds a short reference", () => {
    expect(makeReference("Ember", () => 0.4821)).toBe("EM-4821");
  });
});
