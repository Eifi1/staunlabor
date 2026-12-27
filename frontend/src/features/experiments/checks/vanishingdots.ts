import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./vanishingdots.json";

const SHARE: CheckSymbol = { tex: "p", key: "vanishingdots_p" };
const RATE: CheckSymbol = { tex: "N", key: "vanishingdots_N", unit: "1/min" };

export const CHECKS = exhibitChecks(cases, {
  turn: {
    tex: String.raw`U = \frac{1}{f}`,
    symbols: [
      { tex: "U", key: "vanishingdots_U", unit: "s" },
      { tex: "f", key: "vanishingdots_f", unit: "1/s" },
    ],
  },
  half: {
    tex: String.raw`q = \frac{N_7}{N_1}`,
    symbols: [
      { tex: "q", key: "vanishingdots_q" },
      { tex: "N_7", key: "vanishingdots_N7", unit: "1/min" },
      { tex: "N_1", key: "vanishingdots_N1", unit: "1/min" },
    ],
  },
  gone: {
    tex: String.raw`T_\mathrm{0} = \frac{60\,p}{N}`,
    symbols: [{ tex: String.raw`T_\mathrm{0}`, key: "vanishingdots_T", unit: "s" }, SHARE, RATE],
  },
  dim: {
    tex: String.raw`p = \frac{t_\mathrm{0}}{t}`,
    symbols: [
      SHARE,
      { tex: String.raw`t_\mathrm{0}`, key: "vanishingdots_t0", unit: "s" },
      { tex: "t", key: "vanishingdots_t", unit: "s" },
    ],
  },
  three: {
    tex: "P = 1 - (1 - p)^3",
    symbols: [{ tex: "P", key: "vanishingdots_P" }, SHARE],
  },
  seat: {
    tex: String.raw`a = \frac{w}{2 \tan 7.5^\circ}`,
    symbols: [
      { tex: "a", key: "vanishingdots_a", unit: "cm" },
      { tex: "w", key: "vanishingdots_w", unit: "cm" },
    ],
  },
});
