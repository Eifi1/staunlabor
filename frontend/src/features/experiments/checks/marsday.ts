import { exhibitChecks } from "../check-types";
import cases from "./marsday.json";

const H = { tex: "h", key: "marsday_h", unit: "h" };
const S = { tex: "S", key: "marsday_S", unit: "d" };

export const CHECKS = exhibitChecks(cases, {
  spirit: {
    tex: String.raw`\begin{gathered} M = \frac{\begin{gathered} 2453008.07471 \\ {} - 2451549.5 \end{gathered}}{1.0274912517} \\ {} + 44796 - 0.0009626 \\ h = 24\,(M - \lfloor M\rfloor) \end{gathered}`,
    symbols: [{ tex: "M", key: "marsday_M" }, H],
  },
  landing: {
    tex: String.raw`h = 5\ \text{h}\ 53\ \text{min}`,
    symbols: [H],
  },
  pace: {
    tex: String.raw`t = 73\,S \approx 75\ \text{d}`,
    symbols: [{ tex: "t", key: "marsday_t", unit: "d" }, S],
  },
  round: {
    tex: String.raw`T = \frac{S\cdot 1\ \text{d}}{S - 1\ \text{d}} \approx 5 \cdot 7\ \text{d}`,
    symbols: [{ tex: "T", key: "marsday_T", unit: "d" }, S],
  },
  alike: {
    tex: String.raw`g = t_{\text{E}} - t_{\text{M}} \approx 0`,
    symbols: [
      { tex: "g", key: "marsday_g", unit: "h" },
      { tex: String.raw`t_{\text{E}}`, key: "marsday_tE", unit: "h" },
      { tex: String.raw`t_{\text{M}}`, key: "marsday_tM", unit: "h" },
    ],
  },
  sol: {
    tex: String.raw`\begin{gathered} \Delta = R\,\frac{J + 1}{J} - 86400\ \text{s} \\ R = 88642.663\ \text{s} \\ J = 668.5991 \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "marsday_Delta", unit: "min" },
      { tex: "R", key: "marsday_R", unit: "s" },
      { tex: "J", key: "marsday_J" },
    ],
  },
});
