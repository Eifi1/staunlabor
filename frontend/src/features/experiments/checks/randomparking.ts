import { exhibitChecks } from "../check-types";
import cases from "./randomparking.json";

const MEAN = { tex: "M", key: "randomparking_M" };

export const CHECKS = exhibitChecks(cases, {
  limit: {
    tex: String.raw`\begin{gathered} m = \int_0^\infty e^{-2 f(x)}\,dx \\ f(x) = \int_0^x \frac{1 - e^{-y}}{y}\,dy \end{gathered}`,
    symbols: [
      { tex: "m", key: "randomparking_m" },
      { tex: "f(x)", key: "randomparking_f" },
      { tex: "x", key: "randomparking_x" },
      { tex: "y", key: "randomparking_y" },
    ],
  },
  average: {
    tex: String.raw`\begin{gathered} M = m\,(L + 1) - 1 \\ L = 40 \end{gathered}`,
    symbols: [MEAN, { tex: "m", key: "randomparking_m" }, { tex: "L", key: "randomparking_L" }],
  },
  late: {
    tex: String.raw`\begin{gathered} m - \theta(a) = \frac{e^{-2\gamma}}{a} \\ a = 100 \end{gathered}`,
    symbols: [
      { tex: "m", key: "randomparking_m" },
      { tex: String.raw`\theta(a)`, key: "randomparking_theta" },
      { tex: "a", key: "randomparking_a" },
      { tex: String.raw`\gamma`, key: "randomparking_gamma" },
    ],
  },
  three: {
    tex: String.raw`M = 1 + \frac{2}{2} \cdot 1 = 2`,
    symbols: [MEAN],
  },
  four: {
    tex: String.raw`M = 1 + \frac{2}{3}\,(4 - 2 \ln 2)`,
    symbols: [MEAN, { tex: String.raw`\ln 2`, key: "randomparking_ln" }],
  },
});
