import { describe, expect, it } from "vitest";
import { formatPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { formatSig } from "./format";

describe("the site's numbers", () => {
  it("writes significant digits with the site's minus, not a hyphen", () => {
    expect(formatSig(0.0020485, "en-GB")).toBe("0.002049");
    expect(formatSig(-12.345, "en-GB")).toBe("−12.35");
    expect(formatSig(-0.5, "de-CH", 7)).toBe("−0.5");
  });

  // The kit's since 0.67, which took them from here: held to what the pages
  // wrote with the site's own copies.
  it("writes an exponent in superscript digits, its sign too", () => {
    expect(superscriptNumber(-17)).toBe("⁻¹⁷");
    expect(superscriptNumber(308)).toBe("³⁰⁸");
  });

  it("writes a plain power as one, and any other with its mantissa", () => {
    expect(formatPowerOfTen(1e-4, { locale: "en-GB" })).toBe("10⁻⁴");
    expect(formatPowerOfTen(3.2e-9, { locale: "en-GB" })).toBe("3.2·10⁻⁹");
    expect(formatPowerOfTen(0, { locale: "en-GB" })).toBe("0");
  });
});
