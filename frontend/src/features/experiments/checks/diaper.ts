import { exhibitChecks } from "../check-types";
import cases from "./diaper.json";

const UPTAKE = [
  { tex: "Q", key: "diaper_Q", unit: "g/g" },
  { tex: "c", key: "diaper_cc", unit: "mol/L" },
] as const;

export const CHECKS = exhibitChecks(cases, {
  sea: { tex: String.raw`Q = 22\,c^{-0.43}, \qquad c = 0.6`, symbols: [...UPTAKE] },
  thin: { tex: String.raw`Q = 12\,c^{-0.39}, \qquad c = 0.017`, symbols: [...UPTAKE] },
  tight: { tex: String.raw`Q = 7.7\,c^{-0.24}, \qquad c = 0.05`, symbols: [...UPTAKE] },
  kept_out: {
    tex: String.raw`S = \frac{c_a - c_0}{c_0}, \qquad c_0 = 10\ \text{g/L}`,
    symbols: [
      { tex: "S", key: "diaper_S", unit: "%" },
      { tex: "c_a", key: "diaper_ca", unit: "g/L" },
      { tex: "c_0", key: "diaper_c0", unit: "g/L" },
    ],
  },
  ions: {
    tex: String.raw`\begin{aligned} \Pi &= R\,T\,f\,\frac{m}{M\,V} \\ f &= 0.25, \quad M = 94\ \text{g/mol} \end{aligned}`,
    symbols: [
      { tex: String.raw`\Pi`, key: "diaper_Pi", unit: "kPa" },
      { tex: "R", key: "diaper_R", unit: "J/(mol·K)" },
      { tex: "T", key: "diaper_T", unit: "K" },
      { tex: "f", key: "diaper_f" },
      { tex: "m", key: "diaper_m", unit: "g" },
      { tex: "M", key: "diaper_M", unit: "g/mol" },
      { tex: "V", key: "diaper_V", unit: "L" },
    ],
  },
  least: {
    tex: String.raw`m = \frac{W}{Q}, \qquad Q = 372.6\ \text{g/g}`,
    symbols: [
      { tex: "m", key: "diaper_m", unit: "g" },
      { tex: "W", key: "diaper_W", unit: "g" },
      { tex: "Q", key: "diaper_Q", unit: "g/g" },
    ],
  },
});
