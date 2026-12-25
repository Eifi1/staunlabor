import { exhibitChecks } from "../check-types";
import cases from "./somersault.json";

/** The moment of inertia of a body put together from its pieces, for all three postures. */
const INERTIA = {
  tex: String.raw`I = \sum_k m_k\,\left(i_k^2 + r_k^2\right)`,
  symbols: [
    { tex: "I", key: "somersault_I", unit: "kg·m²" },
    { tex: "m_k", key: "somersault_mk", unit: "kg" },
    { tex: "i_k", key: "somersault_ik", unit: "m" },
    { tex: "r_k", key: "somersault_rk", unit: "m" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  tucked: INERTIA,
  piked: INERTIA,
  stretched: INERTIA,
  flight: {
    tex: String.raw`T = \frac{v + \sqrt{v^2 + 2\,g\,H}}{g}`,
    symbols: [
      { tex: "T", key: "somersault_T", unit: "s" },
      { tex: "v", key: "somersault_v", unit: "m/s" },
      { tex: "g", key: "somersault_g", unit: "m/s²" },
      { tex: "H", key: "somersault_H", unit: "m" },
    ],
  },
  filmed: {
    tex: String.raw`n = \frac{L}{2\pi\,I}`,
    symbols: [
      { tex: "n", key: "somersault_n", unit: "1/s" },
      { tex: "L", key: "somersault_L", unit: "kg·m²/s" },
      { tex: "I", key: "somersault_I", unit: "kg·m²" },
    ],
  },
  work: {
    tex: String.raw`\begin{aligned} W &= \frac{L^2}{2}\,\left(\frac{1}{I_1} - \frac{1}{I_0}\right) \\ &= \frac{75^2}{2}\,\left(\frac{1}{4.1} - \frac{1}{18.9}\right) \end{aligned}`,
    symbols: [
      { tex: "W", key: "somersault_W", unit: "J" },
      { tex: "L", key: "somersault_L", unit: "kg·m²/s" },
      { tex: "I_1", key: "somersault_I1", unit: "kg·m²" },
      { tex: "I_0", key: "somersault_I0", unit: "kg·m²" },
    ],
  },
});
