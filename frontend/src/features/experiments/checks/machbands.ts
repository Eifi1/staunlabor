import { exhibitChecks } from "../check-types";
import cases from "./machbands.json";

const BAND = { tex: "B", key: "machbands_B" };
const TAKEN = { tex: "w", key: "machbands_w" };

export const CHECKS = exhibitChecks(cases, {
  grey: {
    tex: String.raw`\begin{aligned} n = 255\,\big(&1.055 \cdot 0.7^{1/2.4} \\ &- 0.055\big) \end{aligned}`,
    symbols: [{ tex: "n", key: "machbands_n" }],
  },
  two_spreads: {
    tex: String.raw`\begin{aligned} B = \frac{w}{1 - w}\Big( &\frac{1 - 0.9545}{2} \\ &+ \frac{\varphi(0) - \varphi(2)}{2}\Big) \end{aligned}`,
    symbols: [BAND, TAKEN, { tex: String.raw`\varphi`, key: "machbands_phi" }],
  },
  hard: {
    tex: String.raw`B = \frac{w}{2\,(1 - w)}`,
    symbols: [BAND, TAKEN],
  },
  filter: {
    tex: String.raw`A = \int F(y)\,S(x - y)\,dy`,
    symbols: [
      { tex: "A", key: "machbands_A" },
      { tex: "F", key: "machbands_F" },
      { tex: "S", key: "machbands_S" },
      { tex: "y", key: "machbands_y" },
    ],
  },
  alike: {
    tex: String.raw`\frac{g_1}{g_9} = 1`,
    symbols: [{ tex: "g_1,\\ g_9", key: "machbands_g" }],
  },
});
