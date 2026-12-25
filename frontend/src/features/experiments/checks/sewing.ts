import { exhibitChecks } from "../check-types";
import cases from "./sewing.json";

export const CHECKS = exhibitChecks(cases, {
  passes: {
    tex: String.raw`n = \frac{D}{s + h} = \frac{114.3}{1.5875 + 0.5}`,
    symbols: [
      { tex: "n", key: "sewing_n" },
      { tex: "D", key: "sewing_D", unit: "mm" },
      { tex: "s", key: "sewing_s", unit: "mm" },
      { tex: "h", key: "sewing_h", unit: "mm" },
    ],
  },
  eye_speed: {
    tex: String.raw`v = 2\,D\,f = 2 \cdot 0.1143 \cdot \frac{5000}{60}`,
    symbols: [
      { tex: "v", key: "sewing_v", unit: "m/s" },
      { tex: "D", key: "sewing_D", unit: "m" },
      { tex: "f", key: "sewing_f", unit: "1/s" },
    ],
  },
  hook_turn: {
    tex: String.raw`t = \frac{1}{2\,f} = \frac{60}{2 \cdot 3400}\ \text{s}`,
    symbols: [
      { tex: "t", key: "sewing_t", unit: "s" },
      { tex: "f", key: "sewing_f", unit: "1/s" },
    ],
  },
  ratio: {
    tex: String.raw`R = 2\left(1 + \frac{h}{s}\right) = 2\left(1 + \frac{0.36}{1.43}\right)`,
    symbols: [
      { tex: "R", key: "sewing_R" },
      { tex: "h", key: "sewing_h", unit: "mm" },
      { tex: "s", key: "sewing_s", unit: "mm" },
    ],
  },
  twist: {
    tex: "W = N = 8",
    symbols: [
      { tex: "W", key: "sewing_W" },
      { tex: "N", key: "sewing_N" },
    ],
  },
  axle: {
    tex: "W = 0",
    symbols: [{ tex: "W", key: "sewing_W" }],
  },
});
