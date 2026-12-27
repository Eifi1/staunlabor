import { describe, expect, it } from "vitest";
import { formatPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { formatSig, padNumber } from "./format";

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

describe("padNumber", () => {
  it("fills a running number up to the widest, with spaces that do not break the line", () => {
    expect(padNumber("9", "1'177")).toBe("\u2007\u2007\u2007\u202f9");
    expect(padNumber("595.2", "1'041.2")).toBe("\u2007\u202f595.2");
    expect(padNumber("1'177", "1'177")).toBe("1'177");
    expect(padNumber("1'177", "9")).toBe("1'177");
    // As many characters, but a point is narrower than a digit.
    expect(padNumber("7.7", "103")).toBe("\u202f7.7");
  });
});
