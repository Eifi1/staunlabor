import { exhibitChecks } from "../check-types";
import cases from "./straingauge.json";

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`U = \frac{k\,\varepsilon}{4}\,U_0`,
    symbols: [
      { tex: "U", key: "straingauge_U", unit: "V" },
      { tex: "k", key: "straingauge_k" },
      { tex: String.raw`\varepsilon`, key: "straingauge_eps" },
      { tex: "U_0", key: "straingauge_U0", unit: "V" },
    ],
  },
  full: {
    tex: String.raw`U = k\,\varepsilon\,U_0`,
    symbols: [
      { tex: "U", key: "straingauge_U", unit: "V" },
      { tex: "k", key: "straingauge_k" },
      { tex: String.raw`\varepsilon`, key: "straingauge_eps" },
      { tex: "U_0", key: "straingauge_U0", unit: "V" },
    ],
  },
  balance: {
    tex: String.raw`\frac{R_1}{R_2} = \frac{R_4}{R_3} \ \Rightarrow\ R_2 = \frac{R_1\,R_3}{R_4}`,
    symbols: [
      { tex: "R_1", key: "straingauge_R1", unit: "Ω" },
      { tex: "R_2", key: "straingauge_R2", unit: "Ω" },
      { tex: "R_3", key: "straingauge_R3", unit: "Ω" },
      { tex: "R_4", key: "straingauge_R4", unit: "Ω" },
    ],
  },
  cell: {
    tex: String.raw`\frac{U}{U_0} = \frac{k\,\varepsilon}{2}`,
    symbols: [
      { tex: "U", key: "straingauge_U", unit: "V" },
      { tex: "U_0", key: "straingauge_U0", unit: "V" },
      { tex: "k", key: "straingauge_k" },
      { tex: String.raw`\varepsilon`, key: "straingauge_eps" },
    ],
  },
  bar: {
    tex: String.raw`\varepsilon = \frac{F\,L}{S\,E}, \qquad S = \frac{b\,h^2}{6}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "straingauge_eps" },
      { tex: "F", key: "straingauge_F", unit: "N" },
      { tex: "L", key: "straingauge_L", unit: "m" },
      { tex: "S", key: "straingauge_S", unit: "m³" },
      { tex: "E", key: "straingauge_E", unit: "Pa" },
      { tex: "b", key: "straingauge_b", unit: "m" },
      { tex: "h", key: "straingauge_h", unit: "m" },
    ],
  },
  warm: {
    tex: String.raw`\begin{aligned} q &= \bigl(1 + k\,(\beta_\mathrm{A} - \beta_\mathrm{K})\,\Delta T\bigr) \\ &\quad \cdot (1 + \alpha\,\Delta T) \\ m' &= \left(\frac{q}{1 + q} - \frac{1}{2}\right)\frac{4}{k\,\varepsilon_1} \end{aligned}`,
    symbols: [
      { tex: "q", key: "straingauge_q" },
      { tex: "k", key: "straingauge_k" },
      { tex: String.raw`\beta_\mathrm{A}`, key: "straingauge_betaA", unit: "1/K" },
      { tex: String.raw`\beta_\mathrm{K}`, key: "straingauge_betaK", unit: "1/K" },
      { tex: String.raw`\alpha`, key: "straingauge_alpha", unit: "1/K" },
      { tex: String.raw`\Delta T`, key: "straingauge_dT", unit: "K" },
      { tex: "m'", key: "straingauge_mshown", unit: "kg" },
      { tex: String.raw`\varepsilon_1`, key: "straingauge_eps1", unit: "1/kg" },
    ],
  },
});
