import { describe, expect, it } from "vitest";
import { LOOP_HALF_WIDTH, loopHalfWidth, ropePath } from "./bungee-rope";

const numbers = (path: string) => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe("the bungee rope's drawn line", () => {
  it("hangs from the same point and ends at the feet, slack or taut", () => {
    for (const drop of [0, 0.01, 1, 10, 24, 60]) {
      const line = numbers(ropePath(92, 26, 120, drop));
      expect(line.slice(0, 2)).toEqual([92, 26]);
      expect(line.slice(-2)).toEqual([92, 120]);
    }
  });

  it("closes its loop without a jump as it straightens", () => {
    expect(loopHalfWidth(60)).toBe(LOOP_HALF_WIDTH);
    let before = loopHalfWidth(30);
    for (let drop = 30; drop >= 0; drop -= 0.5) {
      expect(Math.abs(loopHalfWidth(drop) - before)).toBeLessThan(0.2);
      before = loopHalfWidth(drop);
    }
    expect(before).toBe(0);
    // A hair before it is taut, no part of it is off the straight line or below the feet.
    const line = numbers(ropePath(92, 26, 120, 0.01));
    line.forEach((v, i) => (i % 2 === 0 ? expect(v).toBeCloseTo(92, 1) : expect(v).toBeLessThan(120.05)));
  });
});
