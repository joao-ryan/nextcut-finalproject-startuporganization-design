import { describe, expect, it } from "vitest";
import { calculateCheckout, resolveMemberTierByPoints } from "./business.js";

describe("business rules", () => {
  it("calculates checkout with percent coupon", () => {
    const result = calculateCheckout(
      [
        { id: "s1", standardPrice: 50, active: true },
        { id: "s2", standardPrice: 30, active: true },
      ],
      ["s1", "s2"],
      { type: "percent", value: 10, active: true },
    );
    expect(result.subtotal).toBe(80);
    expect(result.discount).toBe(8);
    expect(result.total).toBe(72);
  });

  it("resolves loyalty tiers", () => {
    expect(resolveMemberTierByPoints(0)).toBe("silver");
    expect(resolveMemberTierByPoints(499)).toBe("silver");
    expect(resolveMemberTierByPoints(500)).toBe("gold");
    expect(resolveMemberTierByPoints(1500)).toBe("platinum");
    expect(resolveMemberTierByPoints(3000)).toBe("diamond");
  });
});
