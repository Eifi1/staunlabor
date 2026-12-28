import { exhibitChecks } from "../check-types";
import cases from "./missingsquare.json";

const b1 = { tex: "b_1", key: "missingsquare_b1" };
const h1 = { tex: "h_1", key: "missingsquare_h1" };
const b2 = { tex: "b_2", key: "missingsquare_b2" };
const h2 = { tex: "h_2", key: "missingsquare_h2" };

export const CHECKS = exhibitChecks(cases, {
  pieces: {
    tex: String.raw`A = \frac{b_1 h_1}{2} + \frac{b_2 h_2}{2} + b_2 h_1`,
    symbols: [{ tex: "A", key: "missingsquare_A" }, b1, h1, b2, h2],
  },
  hole: {
    tex: String.raw`A' = \frac{b_1 h_1}{2} + \frac{b_2 h_2}{2} + b_1 h_2`,
    symbols: [{ tex: "A'", key: "missingsquare_Agap" }, b1, h1, b2, h2],
  },
  angle: {
    tex: String.raw`\delta = \arctan\frac{h_2}{b_2} - \arctan\frac{h_1}{b_1}`,
    symbols: [{ tex: String.raw`\delta`, key: "missingsquare_delta", unit: "°" }, b1, h1, b2, h2],
  },
  strip: {
    tex: String.raw`S = b_1 h_2 - b_2 h_1`,
    symbols: [{ tex: "S", key: "missingsquare_S" }, b1, h1, b2, h2],
  },
  width: {
    tex: String.raw`w = \frac{S\,k}{\sqrt{b^2 + h^2}}`,
    symbols: [
      { tex: "w", key: "missingsquare_w", unit: "mm" },
      { tex: "S", key: "missingsquare_S" },
      { tex: "k", key: "missingsquare_k", unit: "mm" },
      { tex: "b", key: "missingsquare_b" },
      { tex: "h", key: "missingsquare_h" },
    ],
  },
  larger: {
    tex: String.raw`A' = \frac{b_1 h_1}{2} + \frac{b_2 h_2}{2} + b_1 h_2`,
    symbols: [{ tex: "A'", key: "missingsquare_Agap" }, b1, h1, b2, h2],
  },
});
