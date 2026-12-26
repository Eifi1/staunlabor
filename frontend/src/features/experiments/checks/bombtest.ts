import { exhibitChecks } from "../check-types";
import cases from "./bombtest.json";

const DARK = { tex: "P_D", key: "bombtest_PD" };
const SWALLOWED = { tex: "P_S", key: "bombtest_PS" };
const EFFICIENCY = { tex: String.raw`\eta`, key: "bombtest_eta" };
const SPLITTERS = { tex: "N", key: "bombtest_N" };

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`P_D = \tfrac12 \cdot \tfrac12 = \tfrac14`,
    symbols: [DARK],
  },
  half: {
    tex: String.raw`P_S = \tfrac12`,
    symbols: [SWALLOWED],
  },
  third: {
    tex: String.raw`\eta = \tfrac14 + \tfrac1{4^2} + \tfrac1{4^3} + \dots = \tfrac13`,
    symbols: [EFFICIENCY],
  },
  six: {
    tex: String.raw`P_D = \left[\cos^2\!\left(\tfrac{90^\circ}{N}\right)\right]^N, \quad N = 6`,
    symbols: [DARK, SPLITTERS],
  },
  empty: {
    tex: String.raw`P_H = 1`,
    symbols: [{ tex: "P_H", key: "bombtest_PH" }],
  },
  loss: {
    tex: String.raw`\begin{aligned} \eta &= \frac{P_D}{P_D + P_S} \\ P_D &= (T c)^{N-1}\, c \\ P_S &= (1 - c)\,\frac{1 - (T c)^{N-1}}{1 - T c} \\ c &= \cos^2\!\left(\tfrac{90^\circ}{N}\right) \\ N &= 32, \quad T = 0.95 \end{aligned}`,
    symbols: [EFFICIENCY, DARK, SWALLOWED, { tex: "c", key: "bombtest_c" }, { tex: "T", key: "bombtest_T" }, SPLITTERS],
  },
});
