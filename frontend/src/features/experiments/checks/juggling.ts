import { exhibitChecks } from "../check-types";
import cases from "./juggling.json";

const F = { tex: "F", key: "juggling_F", unit: "s" };
const D = { tex: "D", key: "juggling_D", unit: "s" };
const N = { tex: "N", key: "juggling_N" };
const THROW = { tex: "a_i", key: "juggling_a" };
const PLACE = { tex: "i", key: "juggling_i" };

export const CHECKS = exhibitChecks(cases, {
  two_inches: {
    tex: String.raw`\begin{gathered} h = \frac{g\,F^2}{8}, \quad F = 2\,\tau - D \\ \tau = D = 0.2\ \text{s} \end{gathered}`,
    symbols: [
      { tex: "h", key: "juggling_h", unit: "m" },
      { tex: "g", key: "juggling_g", unit: "m/s²" },
      F,
      { tex: String.raw`\tau`, key: "juggling_tau", unit: "s" },
      D,
    ],
  },
  twice: {
    tex: String.raw`\frac{F}{D} = 2`,
    symbols: [F, D],
  },
  shannon: {
    tex: String.raw`\begin{gathered} (F + D)\,H = (V + D)\,N \\ (3 + 3) \cdot 2 = (1 + 3) \cdot 3 \end{gathered}`,
    symbols: [F, D, { tex: "H", key: "juggling_H" }, { tex: "V", key: "juggling_V", unit: "s" }, N],
  },
  higher: {
    tex: String.raw`\frac{h_5}{h_3} = \left(\frac{5 - 2k}{3 - 2k}\right)^2, \quad k = \frac{2}{3}`,
    symbols: [
      { tex: "h_5", key: "juggling_h5", unit: "m" },
      { tex: "h_3", key: "juggling_h3", unit: "m" },
      { tex: "k", key: "juggling_k" },
    ],
  },
  three_balls: {
    tex: String.raw`N = \frac{4 + 5 + 1 + 4 + 1}{5}`,
    symbols: [N],
  },
  together: {
    tex: String.raw`\begin{gathered} i + a_i = 5 \\ 0 + 5 = 1 + 4 = 2 + 3 \end{gathered}`,
    symbols: [PLACE, THROW],
  },
});
