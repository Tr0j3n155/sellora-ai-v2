import { describe, expect, it } from "vitest";
import { computeTotals, fromCents, multiply, toCents } from "@/lib/money";

describe("money", () => {
  it("converts without float drift", () => {
    expect(toCents("19.99")).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(fromCents(1999)).toBe("19.99");
  });

  it("multiplies integer cents", () => {
    expect(multiply(1250, 3)).toBe(3750);
    expect(() => multiply(1250, 1.5)).toThrow();
  });

  it("applies discount before tax and never discounts below zero", () => {
    const totals = computeTotals({
      lines: [{ unitPriceCents: 1000, quantity: 2 }],
      discountCents: 500,
      taxRatePercent: 14,
      shippingCents: 250,
    });
    expect(totals.subtotalCents).toBe(2000);
    expect(totals.discountCents).toBe(500);
    expect(totals.taxCents).toBe(210);
    expect(totals.totalCents).toBe(1960);
  });

  it("caps a discount at the subtotal", () => {
    const totals = computeTotals({ lines: [{ unitPriceCents: 500, quantity: 1 }], discountCents: 900 });
    expect(totals.discountCents).toBe(500);
    expect(totals.totalCents).toBe(0);
  });
});
