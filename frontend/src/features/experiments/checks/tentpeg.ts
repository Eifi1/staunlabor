import { exhibitChecks } from "../check-types";
import cases from "./tentpeg.json";

const HOLD = {
  tex: String.raw`\begin{gathered} P = \frac{1}{\sqrt{\left(\frac{\sin\beta}{A}\right)^2 + \left(\frac{\cos\beta}{B}\right)^2}} \\ \beta = 45^\circ \end{gathered}`,
  symbols: [
    { tex: "P", key: "tentpeg_P", unit: "N" },
    { tex: "A", key: "tentpeg_A", unit: "N" },
    { tex: "B", key: "tentpeg_B", unit: "N" },
    { tex: String.raw`\beta`, key: "tentpeg_beta", unit: "°" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  pull: {
    tex: String.raw`T = \frac{H}{\cos\beta}`,
    symbols: [
      { tex: "T", key: "tentpeg_T", unit: "N" },
      { tex: "H", key: "tentpeg_H", unit: "N" },
      { tex: String.raw`\beta`, key: "tentpeg_beta", unit: "°" },
    ],
  },
  loam_long: HOLD,
  loam_short: HOLD,
  sand_long: HOLD,
  steeper: {
    tex: String.raw`C_l = \frac{P(\beta)}{P(45^\circ)}, \quad \tan\beta = \frac{3}{2}`,
    symbols: [
      { tex: "C_l", key: "tentpeg_Cl" },
      { tex: "P", key: "tentpeg_P", unit: "N" },
      { tex: String.raw`\beta`, key: "tentpeg_beta", unit: "°" },
    ],
  },
  square: {
    tex: String.raw`P = B\,\cos\alpha, \quad \alpha = \beta`,
    symbols: [
      { tex: "P", key: "tentpeg_P", unit: "N" },
      { tex: "B", key: "tentpeg_B", unit: "N" },
      { tex: String.raw`\alpha`, key: "tentpeg_alpha", unit: "°" },
      { tex: String.raw`\beta`, key: "tentpeg_beta", unit: "°" },
    ],
  },
});
