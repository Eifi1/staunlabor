import { exhibitChecks } from "../check-types";
import cases from "./perioddoubling.json";

const r = { tex: "r", key: "perioddoubling_r" };

export const CHECKS = exhibitChecks(cases, {
  first: {
    tex: String.raw`x_{n+1} = r\,x_n\,(1 - x_n)`,
    symbols: [{ tex: "x_n", key: "perioddoubling_xn", unit: "%" }, r],
  },
  pair: {
    tex: String.raw`\begin{gathered}x_- = \frac{1}{2r}\,\bigl(r + 1 \\ {} - \sqrt{(r-3)(r+1)}\,\bigr)\end{gathered}`,
    symbols: [{ tex: "x_-", key: "perioddoubling_xm", unit: "%" }, r],
  },
  fork: { tex: String.raw`r_2 = 1 + \sqrt{6}`, symbols: [{ tex: "r_2", key: "perioddoubling_r2" }] },
  ratio: {
    tex: String.raw`\delta = \lim_{k\to\infty} \frac{r_k - r_{k-1}}{r_{k+1} - r_k}`,
    symbols: [
      { tex: "\\delta", key: "perioddoubling_delta" },
      { tex: "r_k", key: "perioddoubling_rk" },
    ],
  },
  window: { tex: String.raw`r_3 = 1 + \sqrt{8}`, symbols: [{ tex: "r_3", key: "perioddoubling_r3" }] },
  chaos: {
    tex: String.raw`q = e^{\lambda},\quad \lambda = \ln 2`,
    symbols: [
      { tex: "q", key: "perioddoubling_q" },
      { tex: "\\lambda", key: "perioddoubling_lambda" },
    ],
  },
});
