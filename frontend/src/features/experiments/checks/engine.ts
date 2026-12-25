import { exhibitChecks } from "../check-types";
import cases from "./engine.json";

export const CHECKS = exhibitChecks(cases, {
  six: {
    tex: String.raw`\eta = 1 - r^{1-\gamma} = 1 - 6^{-0.4} = 0.51`,
    symbols: [
      { tex: String.raw`\eta`, key: "engine_eta" },
      { tex: "r", key: "engine_r" },
      { tex: String.raw`\gamma`, key: "engine_gamma" },
    ],
  },
  spent: {
    tex: String.raw`T_4 = \left(T_1\,r^{\gamma-1} + \frac{q}{c_v}\right) r^{1-\gamma} = \left(689 + \frac{800}{0.717}\right) \cdot 8^{-0.4}`,
    symbols: [
      { tex: "T_4", key: "engine_T4", unit: "K" },
      { tex: "T_1", key: "engine_T1", unit: "K" },
      { tex: "r", key: "engine_r" },
      { tex: String.raw`\gamma`, key: "engine_gamma" },
      { tex: "q", key: "engine_q", unit: "kJ/kg" },
      { tex: "c_v", key: "engine_cv", unit: "kJ/(kg·K)" },
    ],
  },
  net: {
    tex: String.raw`w = \left(1 - r^{1-\gamma}\right) q = \left(1 - 8^{-0.4}\right) \cdot 800`,
    symbols: [
      { tex: "w", key: "engine_w", unit: "kJ/kg" },
      { tex: "r", key: "engine_r" },
      { tex: String.raw`\gamma`, key: "engine_gamma" },
      { tex: "q", key: "engine_q", unit: "kJ/kg" },
    ],
  },
  rod: {
    tex: String.raw`x = R + l - \sqrt{l^2 - R^2} = 43 + 145 - \sqrt{145^2 - 43^2}`,
    symbols: [
      { tex: "x", key: "engine_x", unit: "mm" },
      { tex: "R", key: "engine_R", unit: "mm" },
      { tex: "l", key: "engine_l", unit: "mm" },
    ],
  },
  torque: {
    tex: String.raw`\bar M = \frac{p_m\,V_d\,i}{2\pi} = \frac{6.22 \cdot 10^5 \cdot 0.001998 \cdot 0.5}{2\pi}`,
    symbols: [
      { tex: String.raw`\bar M`, key: "engine_M", unit: "N·m" },
      { tex: "p_m", key: "engine_pm", unit: "Pa" },
      { tex: "V_d", key: "engine_Vd", unit: "m³" },
      { tex: "i", key: "engine_i" },
    ],
  },
  wheel: {
    tex: String.raw`E = \tfrac12 J \omega^2 = \tfrac12 \cdot \tfrac12 m R_w^2 \cdot \left(\frac{2\pi \cdot 1000}{60}\right)^2`,
    symbols: [
      { tex: "E", key: "engine_E", unit: "J" },
      { tex: "J", key: "engine_J", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "engine_omega", unit: "rad/s" },
      { tex: "m", key: "engine_m", unit: "kg" },
      { tex: "R_w", key: "engine_Rw", unit: "m" },
    ],
  },
});
