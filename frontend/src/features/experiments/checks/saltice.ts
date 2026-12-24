import { exhibitChecks } from "../check-types";
import cases from "./saltice.json";

export const CHECKS = exhibitChecks(cases, {
  coldest: {
    tex: String.raw`T_E = -21.12\,^\circ\mathrm{C}`,
    symbols: [{ tex: "T_E", key: "saltice_TE", unit: "°C" }],
  },
  twenty: {
    tex: String.raw`\begin{gathered} p = \frac{25}{25 + 100} = 20\,\% \\ T = -16.611\,^\circ\mathrm{C} \end{gathered}`,
    symbols: [
      { tex: "p", key: "saltice_p", unit: "%" },
      { tex: "T", key: "saltice_T", unit: "°C" },
    ],
  },
  line: {
    tex: String.raw`\begin{gathered} T = -i\,K_f\,b \\ {} = -2 \cdot 1.86 \cdot 0.171 \\ {} = -0.637\,^\circ\mathrm{C} \end{gathered}`,
    symbols: [
      { tex: "T", key: "saltice_T", unit: "°C" },
      { tex: "i", key: "saltice_i" },
      { tex: "K_f", key: "saltice_Kf", unit: "K·kg/mol" },
      { tex: "b", key: "saltice_b", unit: "mol/kg" },
    ],
  },
  gram: {
    tex: String.raw`\frac{M}{S} = 3.2`,
    symbols: [
      { tex: "M", key: "saltice_M", unit: "g" },
      { tex: "S", key: "saltice_S", unit: "g" },
    ],
  },
  store: {
    tex: String.raw`\frac{Q}{M + S} = 233\ \mathrm{J/g}`,
    symbols: [
      { tex: "Q", key: "saltice_Q", unit: "J" },
      { tex: "M", key: "saltice_M", unit: "g" },
      { tex: "S", key: "saltice_S", unit: "g" },
    ],
  },
  closed: {
    tex: String.raw`\begin{gathered} M = \frac{Z}{L + q - w} = 14.45\,\mathrm{g} \\ Z = 21.1 \cdot (100 \cdot 2.05 \\ {} + 5 \cdot 0.853) \end{gathered}`,
    symbols: [
      { tex: "M", key: "saltice_M", unit: "g" },
      { tex: "Z", key: "saltice_Z", unit: "J" },
      { tex: "L", key: "saltice_L", unit: "J/g" },
      { tex: "q", key: "saltice_q", unit: "J/g" },
      { tex: "w", key: "saltice_w", unit: "J/g" },
    ],
  },
});
