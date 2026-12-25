import { exhibitChecks } from "../check-types";
import cases from "./chromatography.json";

export const CHECKS = exhibitChecks(cases, {
  water: {
    tex: String.raw`h = 130\,\mathrm{mm}\,\sqrt{\frac{7.5\,\mathrm{min}}{30\,\mathrm{min}}}`,
    symbols: [{ tex: "h", key: "chromatography_h", unit: "mm" }],
  },
  held: {
    tex: String.raw`x = \frac{\ell}{1 + k}`,
    symbols: [
      { tex: "x", key: "chromatography_x", unit: "mm" },
      { tex: String.raw`\ell`, key: "chromatography_l", unit: "mm" },
      { tex: "k", key: "chromatography_k" },
    ],
  },
  tosses: {
    tex: String.raw`w = 4\,\delta\,\sqrt{n\,R_f\,(1 - R_f)}`,
    symbols: [
      { tex: "w", key: "chromatography_w", unit: "mm" },
      { tex: String.raw`\delta`, key: "chromatography_delta", unit: "mm" },
      { tex: "n", key: "chromatography_n" },
      { tex: "R_f", key: "chromatography_R" },
    ],
  },
  neighbours: {
    tex: String.raw`R_s = \frac{2\,(x_1 - x_2)}{w_1 + w_2}`,
    symbols: [
      { tex: "R_s", key: "chromatography_Rs" },
      { tex: "x_1, x_2", key: "chromatography_xs", unit: "mm" },
      { tex: "w_1, w_2", key: "chromatography_ws", unit: "mm" },
    ],
  },
  four_times: {
    tex: String.raw`R_s(4\,\ell) = \sqrt{4}\,R_s(\ell)`,
    symbols: [
      { tex: "R_s", key: "chromatography_Rs" },
      { tex: String.raw`\ell`, key: "chromatography_l", unit: "mm" },
    ],
  },
  overlap: {
    tex: String.raw`q(R_s = 1.5) = 0.0013`,
    symbols: [
      { tex: "q", key: "chromatography_q" },
      { tex: "R_s", key: "chromatography_Rs" },
    ],
  },
});
