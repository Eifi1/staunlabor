import { exhibitChecks } from "../check-types";
import cases from "./missingpiece.json";

const CHANCE = { tex: "p", key: "missingpiece_p" };
const RUN = { tex: "P", key: "missingpiece_P" };
const NOTE = { tex: "x", key: "missingpiece_x" };
const OTHER = { tex: "z", key: "missingpiece_z" };
const SPARE = { tex: "D", key: "missingpiece_D", unit: "dB" };
const LEVEL = { tex: "L", key: "missingpiece_L", unit: "dB" };

export const CHECKS = exhibitChecks(cases, {
  temperley: {
    tex: String.raw`p = \frac{P(58,\,60,\,62)}{P(58,\,60)} = e^{-1.955}`,
    symbols: [CHANCE, RUN],
  },
  page: {
    tex: String.raw`p(x) = \frac{P(\dots x \dots)}{\sum_{z} P(\dots z \dots)}`,
    symbols: [CHANCE, RUN, NOTE, OTHER],
  },
  alone: {
    tex: String.raw`p(x) = \frac{P(x)}{\sum_{z} P(z)}`,
    symbols: [CHANCE, RUN, NOTE, OTHER],
  },
  dice: {
    tex: String.raw`S = \log_2 \frac{1}{p}`,
    symbols: [{ tex: "S", key: "missingpiece_S", unit: "bit" }, CHANCE],
  },
  silence: {
    tex: String.raw`\begin{aligned} D &= 3.64\,f^{-0.8} \\ &\quad - 6.5\,e^{-0.6\,(f - 3.3)^2} \\ &\quad + 0.001\,f^4 - L \end{aligned}`,
    symbols: [SPARE, { tex: "f", key: "missingpiece_f", unit: "kHz" }, LEVEL],
  },
  noise: {
    tex: String.raw`D = N + 10 \log_{10}\frac{0.4\,b}{f_2 - f_1} - L`,
    symbols: [
      SPARE,
      { tex: "N", key: "missingpiece_N", unit: "dB" },
      { tex: "b", key: "missingpiece_b", unit: "Hz" },
      { tex: String.raw`f_1,\ f_2`, key: "missingpiece_edges", unit: "Hz" },
      LEVEL,
    ],
  },
});
