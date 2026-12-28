import { exhibitChecks } from "../check-types";
import cases from "./blackout.json";

const LIMIT = { tex: "u", key: "blackout_u", unit: "MW" };
const TWIN = { tex: "f", key: "blackout_f", unit: "MW" };
const UNIT = { tex: "E", key: "blackout_E", unit: "MW" };
const SUPPLIED = { tex: "Y", key: "blackout_Y" };

export const CHECKS = exhibitChecks(cases, {
  twin: {
    tex: String.raw`\begin{gathered} f = \frac{2M}{2M + 0.5}\,E \\ M = 2, \quad E = 1000\ \text{MW} \end{gathered}`,
    symbols: [TWIN, { tex: "M", key: "blackout_M" }, UNIT],
  },
  tie: {
    tex: String.raw`u = \tfrac{1}{9}\,E, \quad E = 1000\ \text{MW}`,
    symbols: [LIMIT, UNIT],
  },
  factor: {
    tex: String.raw`a = \frac{1}{K}, \quad K = 1.2`,
    symbols: [
      { tex: "a", key: "blackout_a" },
      { tex: "K", key: "blackout_K" },
    ],
  },
  rule: {
    tex: String.raw`Y = 1`,
    symbols: [SUPPLIED],
  },
  shed: {
    tex: String.raw`\begin{gathered} s = 1 - \frac{u}{f} \\ u = 600\ \text{MW}, \quad f = \tfrac{8}{9} \cdot 1000\ \text{MW} \end{gathered}`,
    symbols: [{ tex: "s", key: "blackout_s" }, LIMIT, TWIN],
  },
  island: {
    tex: String.raw`\begin{gathered} Y = \frac{P_A + P_B}{P_A + P_B + P_C} \\ = \frac{1400 + 1500}{5100} \end{gathered}`,
    symbols: [SUPPLIED, { tex: "P_A,\\ P_B,\\ P_C", key: "blackout_P", unit: "MW" }],
  },
});
