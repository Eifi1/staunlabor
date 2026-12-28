import { exhibitChecks } from "../check-types";
import cases from "./treerings.json";

const T = { tex: "t", key: "treerings_t" };
const YEARS = { tex: "N", key: "treerings_N" };

export const CHECKS = exhibitChecks(cases, {
  table: {
    tex: String.raw`p(t \ge 3.390) = 0.05\,\%`,
    symbols: [{ tex: "p", key: "treerings_p" }, T],
  },
  hundred: {
    tex: String.raw`P = 1 - (1 - 0.05)^{100}`,
    symbols: [{ tex: "P", key: "treerings_P" }],
  },
  slope: {
    tex: String.raw`\begin{gathered} t = \frac{b}{s_b} \\[4pt] s_b^2 = \frac{\sum e_i^2}{(N - 2)\sum (x_i - \bar{x})^2} \end{gathered}`,
    symbols: [
      T,
      { tex: "b", key: "treerings_b" },
      { tex: "s_b", key: "treerings_sb" },
      { tex: "e_i", key: "treerings_e" },
      { tex: "x_i", key: "treerings_x" },
      { tex: String.raw`\bar{x}`, key: "treerings_xmean" },
      YEARS,
    ],
  },
  spread: {
    tex: String.raw`\begin{aligned} \sigma^2 &= 1 + 2\,(0.3^2 + 0.35^2 \\ &\quad + 0.1^2 + 0.05^2) \end{aligned}`,
    symbols: [{ tex: String.raw`\sigma`, key: "treerings_sigma" }],
  },
  right: {
    tex: String.raw`t = \rho\,\sqrt{\frac{N - 2}{1 - \rho^2}} = 0.6\,\sqrt{\frac{54}{0.64}}`,
    symbols: [T, { tex: String.raw`\rho`, key: "treerings_rho" }, YEARS],
  },
  oldest: {
    tex: String.raw`\begin{aligned} J &= 2025 - 4\,(R - O) \\ &\quad - (R - 1) \end{aligned}`,
    symbols: [
      { tex: "J", key: "treerings_J" },
      { tex: "R", key: "treerings_R" },
      { tex: "O", key: "treerings_O" },
    ],
  },
});
