import { exhibitChecks } from "../check-types";
import cases from "./spacethrow.json";

export const CHECKS = exhibitChecks(cases, {
  exercise: {
    tex: String.raw`\begin{gathered} M\,v_0 = m\,w - (M - m)\,v \\ t = \frac{d}{v} \end{gathered}`,
    symbols: [
      { tex: "M", key: "spacethrow_M", unit: "kg" },
      { tex: "v_0", key: "spacethrow_v0", unit: "m/s" },
      { tex: "m", key: "spacethrow_m", unit: "kg" },
      { tex: "w", key: "spacethrow_w", unit: "m/s" },
      { tex: "v", key: "spacethrow_v", unit: "m/s" },
      { tex: "d", key: "spacethrow_d", unit: "m" },
      { tex: "t", key: "spacethrow_t", unit: "s" },
    ],
  },
  minutes: {
    tex: String.raw`\begin{gathered} v = u\,\frac{m}{M} \\ t = \frac{d}{v} \end{gathered}`,
    symbols: [
      { tex: "v", key: "spacethrow_v", unit: "m/s" },
      { tex: "u", key: "spacethrow_u", unit: "m/s" },
      { tex: "m", key: "spacethrow_m", unit: "kg" },
      { tex: "M", key: "spacethrow_M", unit: "kg" },
      { tex: "d", key: "spacethrow_d", unit: "m" },
      { tex: "t", key: "spacethrow_t", unit: "s" },
    ],
  },
  momentum: {
    tex: String.raw`\begin{gathered} p = M\,v_0 \\ = m\,(w_1 + w_2 + w_3) - M_1\,v \end{gathered}`,
    symbols: [
      { tex: "p", key: "spacethrow_p", unit: "kg·m/s" },
      { tex: "M", key: "spacethrow_M", unit: "kg" },
      { tex: "v_0", key: "spacethrow_v0", unit: "m/s" },
      { tex: "m", key: "spacethrow_m", unit: "kg" },
      { tex: "w_1, w_2, w_3", key: "spacethrow_ws", unit: "m/s" },
      { tex: "M_1", key: "spacethrow_M1", unit: "kg" },
      { tex: "v", key: "spacethrow_v", unit: "m/s" },
    ],
  },
  limit: {
    tex: String.raw`v_\infty = u\,\ln\frac{M}{M_1}`,
    symbols: [
      { tex: String.raw`v_\infty`, key: "spacethrow_vinf", unit: "m/s" },
      { tex: "u", key: "spacethrow_u", unit: "m/s" },
      { tex: "M", key: "spacethrow_M", unit: "kg" },
      { tex: "M_1", key: "spacethrow_M1", unit: "kg" },
    ],
  },
  work: {
    tex: String.raw`\begin{gathered} \Delta v = v_\text{eff}\,\frac{B}{\sqrt{M_1\,M}} \\ v_\text{eff}^2 = \frac{2\,W}{B} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta v`, key: "spacethrow_dv", unit: "m/s" },
      { tex: String.raw`v_\text{eff}`, key: "spacethrow_veff", unit: "m/s" },
      { tex: "B", key: "spacethrow_B", unit: "kg" },
      { tex: "M_1", key: "spacethrow_M1", unit: "kg" },
      { tex: "M", key: "spacethrow_M", unit: "kg" },
      { tex: "W", key: "spacethrow_W", unit: "J" },
    ],
  },
});
