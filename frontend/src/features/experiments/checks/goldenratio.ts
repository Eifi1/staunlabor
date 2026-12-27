import { exhibitChecks } from "../check-types";
import cases from "./goldenratio.json";

const WHOLE = { tex: "a", key: "goldenratio_a" };
const PHI = { tex: String.raw`\varphi`, key: "goldenratio_phi" };
const WIDTH = { tex: "w", key: "goldenratio_w", unit: "ft" };
const HEIGHT = { tex: "h", key: "goldenratio_h", unit: "ft" };

export const CHECKS = exhibitChecks(cases, {
  cosine: { tex: String.raw`\frac{a}{b} = 2 \cos 36^\circ`, symbols: [WHOLE, { tex: "b", key: "goldenratio_b" }] },
  cuts: {
    tex: String.raw`\frac{a}{b} = \frac{b}{c} = \frac{c}{m} = \varphi`,
    symbols: [
      WHOLE,
      { tex: "b", key: "goldenratio_b" },
      { tex: "c", key: "goldenratio_c" },
      { tex: "m", key: "goldenratio_m" },
      PHI,
    ],
  },
  front: { tex: String.raw`\frac{w}{h} = \frac{101.3125}{45.0833}`, symbols: [WIDTH, HEIGHT] },
  gable: { tex: String.raw`\frac{w}{h} = \frac{101.3125}{59}`, symbols: [WIDTH, HEIGHT] },
  column: {
    tex: String.raw`\frac{H}{s + d} = \frac{65}{6 + 34}`,
    symbols: [
      { tex: "H", key: "goldenratio_H", unit: "ft" },
      { tex: "s", key: "goldenratio_s", unit: "ft" },
      { tex: "d", key: "goldenratio_d", unit: "ft" },
    ],
  },
  lots: {
    tex: String.raw`E = \frac{n(n-1)}{2} \cdot \frac{2t}{\varphi\,(1 - t^2)}`,
    symbols: [
      { tex: "E", key: "goldenratio_E" },
      { tex: "n", key: "goldenratio_n" },
      { tex: "t", key: "goldenratio_t" },
      PHI,
    ],
  },
});
