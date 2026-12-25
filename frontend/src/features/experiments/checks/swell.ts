import { exhibitChecks } from "../check-types";
import cases from "./swell.json";

export const CHECKS = exhibitChecks(cases, {
  tendays: {
    tex: String.raw`t = \frac{4\pi\,X}{g\,T} = \frac{4\pi \cdot 10^7}{9.81 \cdot 15}`,
    symbols: [
      { tex: "t", key: "swell_t", unit: "s" },
      { tex: "X", key: "swell_X", unit: "m" },
      { tex: "g", key: "swell_g", unit: "m/s²" },
      { tex: "T", key: "swell_T", unit: "s" },
    ],
  },
  later: {
    tex: String.raw`T_1 = \frac{4\pi\,X}{g\,(t - \Delta t)}`,
    symbols: [
      { tex: "T_1", key: "swell_T1", unit: "s" },
      { tex: "X", key: "swell_X", unit: "m" },
      { tex: "g", key: "swell_g", unit: "m/s²" },
      { tex: "t", key: "swell_t", unit: "s" },
      { tex: String.raw`\Delta t`, key: "swell_dt", unit: "s" },
    ],
  },
  guadalupe: {
    tex: String.raw`X = \frac{g\,\Delta t}{4\pi}\Big/\Big(\frac{1}{T_2} - \frac{1}{T_1}\Big)`,
    symbols: [
      { tex: "X", key: "swell_X", unit: "m" },
      { tex: "g", key: "swell_g", unit: "m/s²" },
      { tex: String.raw`\Delta t`, key: "swell_dt", unit: "s" },
      { tex: "T_1", key: "swell_T1", unit: "s" },
      { tex: "T_2", key: "swell_T2", unit: "s" },
    ],
  },
  half: {
    tex: String.raw`c_g = \frac12 \cdot \frac{g\,T}{2\pi}`,
    symbols: [
      { tex: "c_g", key: "swell_cg", unit: "m/s" },
      { tex: "g", key: "swell_g", unit: "m/s²" },
      { tex: "T", key: "swell_T", unit: "s" },
    ],
  },
  waves: {
    tex: String.raw`N = \frac{n}{2} = \frac{11.5}{2}`,
    symbols: [
      { tex: "N", key: "swell_Nx" },
      { tex: "n", key: "swell_n" },
    ],
  },
  origin: {
    tex: String.raw`\begin{aligned} t &= \frac{\Delta t}{T_2}\Big/\Big(\frac{1}{T_2} - \frac{1}{T_1}\Big) \\ &= \Delta t\,\frac{T_1}{T_1 - T_2} \end{aligned}`,
    symbols: [
      { tex: "t", key: "swell_t", unit: "s" },
      { tex: String.raw`\Delta t`, key: "swell_dt", unit: "s" },
      { tex: "T_1", key: "swell_T1", unit: "s" },
      { tex: "T_2", key: "swell_T2", unit: "s" },
    ],
  },
});
