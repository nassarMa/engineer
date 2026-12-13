import { describe, expect, it } from "vitest";
import { askMessage, inquiryMessage, validateBuyer } from "./inquiry";
import { paintings } from "@/data/paintings";
import { formatMoney, sum } from "./money";
import { messageFromLink, whatsappLink } from "./whatsapp";

const money = { currency: "ILS", locale: "en-IL" };

describe("money", () => {
  it("formats whole agorot amounts without decimals and keeps cents when present", () => {
    expect(formatMoney(180000, money).replace(/[  ]/g, " ")).toMatch(/1,800/);
    expect(formatMoney(180050, money)).toMatch(/1,800\.50/);
    expect(sum([1, 2, 3])).toBe(6);
  });
});

describe("validateBuyer", () => {
  it("requires a name, a reachable phone and a city", () => {
    const errs = validateBuyer({ name: "", phone: "12", city: "" });
    expect(Object.keys(errs).sort()).toEqual(["city", "name", "phone"]);
    expect(validateBuyer({ name: "Dana", phone: "+972 50-000-0000", city: "Haifa" })).toEqual({});
  });
});

describe("inquiryMessage", () => {
  it("lists each work with size and price, the total, then the buyer, and survives the wa.me round trip", () => {
    const works = [paintings[0], paintings[2]];
    const msg = inquiryMessage(works, { name: "Dana", phone: "0500000000", city: "Haifa", note: "Weekend delivery" }, money, "Atelier M.A.");
    expect(msg).toContain(`- ${paintings[0].title} (90 x 63 cm)`);
    expect(msg).toContain(`- ${paintings[2].title} (70 x 51 cm)`);
    expect(msg).toContain("Total:");
    expect(msg).toContain("4,400");
    expect(msg).toContain("Name: Dana\nPhone: 0500000000\nCity: Haifa\nNote: Weekend delivery");
    expect(messageFromLink(whatsappLink("972500000000", msg))).toBe(msg);
  });
  it("writes a short availability question for one work", () => {
    expect(askMessage(paintings[1], "Atelier M.A.")).toContain(`"${paintings[1].title}" (70 x 50 cm)`);
  });
});

describe("catalogue", () => {
  it("has unique slugs, integer prices and sensible ratios", () => {
    const slugs = new Set(paintings.map((p) => p.slug));
    expect(slugs.size).toBe(paintings.length);
    for (const p of paintings) {
      expect(Number.isInteger(p.price)).toBe(true);
      expect(Math.abs(p.size.w / p.size.h - p.ratio)).toBeLessThan(0.12);
    }
  });
});
