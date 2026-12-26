import { exhibitChecks } from "../check-types";
import cases from "./knothold.json";

const MU = { tex: String.raw`\mu`, key: "knothold_mu" };
const EPS = { tex: String.raw`\varepsilon`, key: "knothold_eps" };
const ETA = { tex: String.raw`\eta`, key: "knothold_eta" };
const T0 = { tex: "T_0", key: "knothold_T0", unit: "N" };
const T4 = { tex: "T_4", key: "knothold_T4", unit: "N" };

export const CHECKS = exhibitChecks(cases, {
  thin: {
    tex: String.raw`\eta \approx 4\mu\sqrt{\frac{r}{R}}`,
    symbols: [ETA, MU, { tex: "r", key: "knothold_r", unit: "mm" }, { tex: "R", key: "knothold_R", unit: "mm" }],
  },
  turns: {
    tex: String.raw`T_0 = \frac{T_4}{\varepsilon^2}, \quad \varepsilon = e^{2\pi\mu}`,
    symbols: [T0, T4, EPS, MU],
  },
  walked: {
    tex: String.raw`\begin{aligned} T_1 &= T_0 + \eta\,T_2 \\ T_2 &= \varepsilon\,T_1 \\ T_4 &= \varepsilon\,T_2 + \eta\,T_2 \end{aligned}`,
    symbols: [
      T0,
      { tex: "T_1", key: "knothold_T1", unit: "N" },
      { tex: "T_2", key: "knothold_T2", unit: "N" },
      T4,
      EPS,
      ETA,
    ],
  },
  threshold: {
    tex: String.raw`\eta\,\varepsilon = 1, \quad \varepsilon = e^{2\pi\mu}`,
    symbols: [ETA, EPS, MU],
  },
  other: {
    tex: String.raw`\eta\,\varepsilon = 1, \quad \varepsilon = e^{2\pi\mu}`,
    symbols: [ETA, EPS, MU],
  },
  double: {
    tex: String.raw`\frac{T_0(2\,T_4)}{T_0(T_4)} = 2`,
    symbols: [T0, T4],
  },
});
