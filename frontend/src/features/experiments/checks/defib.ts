import { exhibitChecks } from "../check-types";
import cases from "./defib.json";

export const CHECKS = exhibitChecks(cases, {
  stored: {
    tex: String.raw`\begin{aligned} V_0 &= \sqrt{\frac{2E}{C}} \\ E &= 400\ \text{J}, \quad C = 8\ \text{µF} \end{aligned}`,
    symbols: [
      { tex: "V_0", key: "defib_V0", unit: "V" },
      { tex: "E", key: "defib_E", unit: "J" },
      { tex: "C", key: "defib_C", unit: "F" },
    ],
  },
  falls: {
    tex: String.raw`\begin{aligned} V &= V_0\,e^{-t/(RC)}, \quad V_0 = 10\,000\ \text{V} \\ t &= RC = 8\ \text{ms} \end{aligned}`,
    symbols: [
      { tex: "V", key: "defib_V", unit: "V" },
      { tex: "V_0", key: "defib_V0", unit: "V" },
      { tex: "t", key: "defib_t", unit: "s" },
      { tex: "R", key: "defib_R", unit: "Ω" },
      { tex: "C", key: "defib_C", unit: "F" },
    ],
  },
  current: {
    tex: String.raw`\begin{aligned} I_0 &= \frac{1}{R}\sqrt{\frac{2E}{C}} \\ E &= 150\ \text{J}, \quad C = 100\ \text{µF}, \quad R = 80\ \Omega \end{aligned}`,
    symbols: [
      { tex: "I_0", key: "defib_I0", unit: "A" },
      { tex: "R", key: "defib_R", unit: "Ω" },
      { tex: "E", key: "defib_E", unit: "J" },
      { tex: "C", key: "defib_C", unit: "F" },
    ],
  },
  delivered: {
    tex: String.raw`\begin{aligned} \frac{E_1}{E} &= 1 - e^{-2T/(RC)} \\ T &= 12\ \text{ms}, \quad RC = 8\ \text{ms} \end{aligned}`,
    symbols: [
      { tex: String.raw`E_1`, key: "defib_E1", unit: "J" },
      { tex: "E", key: "defib_E", unit: "J" },
      { tex: "T", key: "defib_T", unit: "s" },
      { tex: "R", key: "defib_R", unit: "Ω" },
      { tex: "C", key: "defib_C", unit: "F" },
    ],
  },
  rest: {
    tex: String.raw`\begin{aligned} |\lambda| &= \frac{b}{a\,\varepsilon} \\ a &= 0.84, \quad b = 0.07, \quad \varepsilon = 0.08 \end{aligned}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "defib_lambda" },
      { tex: "a, b", key: "defib_ab" },
      { tex: String.raw`\varepsilon`, key: "defib_eps" },
    ],
  },
  reach: {
    tex: String.raw`\begin{aligned} s &= \frac{v + b}{a} \ \Rightarrow\ v = a\,s - b \\ s &= 0.8, \quad a = 0.84, \quad b = 0.07 \end{aligned}`,
    symbols: [
      { tex: "s", key: "defib_s" },
      { tex: "v", key: "defib_v" },
      { tex: "a, b", key: "defib_ab" },
    ],
  },
});
