import { exhibitChecks } from "../check-types";
import cases from "./chocolate.json";

const T = { tex: "T", key: "chocolate_T", unit: "°C" };
const T_V = { tex: String.raw`T_\mathrm{V}`, key: "chocolate_TV", unit: "°C" };
const V = { tex: "V", key: "chocolate_V" };
const V_0 = { tex: "V_0", key: "chocolate_V0" };
const t = { tex: "t", key: "chocolate_t", unit: "min" };

export const CHECKS = exhibitChecks(cases, {
  gap: {
    tex: String.raw`N = \#\{\,i : T_i > T\,\}, \qquad T = 31\ \text{°C}`,
    symbols: [
      { tex: "N", key: "chocolate_N" },
      { tex: "i", key: "chocolate_i" },
      { tex: "T_i", key: "chocolate_Ti", unit: "°C" },
      T,
    ],
  },
  seeds: {
    tex: String.raw`1\,\% \le V_0 \le 3\,\%`,
    symbols: [V_0],
  },
  grown: {
    tex: String.raw`\begin{gathered} V = \frac{V_0 + n - n\,(1 - V_0)\,e^{-X}}{V_0 + n + (1 - V_0)\,e^{-X}} \\[4pt] X = (1 + n)\,g\int (T_\mathrm{V} - T)\,\mathrm{d}t \end{gathered}`,
    symbols: [
      V,
      V_0,
      { tex: "n", key: "chocolate_n" },
      { tex: "X", key: "chocolate_X" },
      { tex: "g", key: "chocolate_g", unit: "1/(min·K)" },
      T_V,
      T,
      t,
    ],
  },
  melted: {
    tex: String.raw`V = V_0\,\exp\left(-m\int (T - T_\mathrm{V})\,\mathrm{d}t\right)`,
    symbols: [V, V_0, { tex: "m", key: "chocolate_m", unit: "1/(min·K)" }, T, T_V, t],
  },
  four_days: {
    tex: String.raw`V(4\ \text{d}) = 100\,\%`,
    symbols: [V],
  },
});
