import { exhibitChecks } from "../check-types";
import cases from "./eclipse.json";

export const CHECKS = exhibitChecks(cases, {
  century: {
    tex: String.raw`N = \#\,\{\,k : |\gamma_k| < 1.5433 + u_k\,\}`,
    symbols: [
      { tex: "N", key: "eclipse_N" },
      { tex: "k", key: "eclipse_k" },
      { tex: String.raw`\gamma_k`, key: "eclipse_gamma", unit: "R" },
      { tex: "u_k", key: "eclipse_u", unit: "R" },
    ],
  },
  hour: {
    tex: String.raw`J = 2451550.09766 + 29.530588861\,k + \delta, \qquad k = 341`,
    symbols: [
      { tex: "J", key: "eclipse_J", unit: "d" },
      { tex: "k", key: "eclipse_k" },
      { tex: String.raw`\delta`, key: "eclipse_corr", unit: "d" },
    ],
  },
  distance: {
    tex: String.raw`\gamma = (P\cos F_1 + Q\sin F_1)\,(1 - 0.0048\,|\cos F_1|)`,
    symbols: [
      { tex: String.raw`\gamma`, key: "eclipse_gamma", unit: "R" },
      { tex: "P, Q", key: "eclipse_PQ", unit: "R" },
      { tex: "F_1", key: "eclipse_F1", unit: "°" },
    ],
  },
  season: {
    tex: String.raw`T = S\,\frac{180^\circ}{\Delta F} = 29.5306 \cdot \frac{180}{30.6705} = 173.31\ \text{d}`,
    symbols: [
      { tex: "T", key: "eclipse_T", unit: "d" },
      { tex: "S", key: "eclipse_S", unit: "d" },
      { tex: String.raw`\Delta F`, key: "eclipse_dF", unit: "°" },
    ],
  },
  saros: {
    tex: String.raw`\Delta J = J(341 + 223) - J(341) \approx 223\,S`,
    symbols: [
      { tex: String.raw`\Delta J`, key: "eclipse_saros", unit: "d" },
      { tex: "J", key: "eclipse_J", unit: "d" },
      { tex: "S", key: "eclipse_S", unit: "d" },
    ],
  },
  flat: {
    tex: String.raw`N = \frac{36\,524\ \text{d}}{S} = \frac{36\,524}{29.530589} = 1236.8`,
    symbols: [
      { tex: "N", key: "eclipse_N" },
      { tex: "S", key: "eclipse_S", unit: "d" },
    ],
  },
});
