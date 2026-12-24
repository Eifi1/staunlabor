import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./maxwell.json";
import { G, INERTIA, MASS_WHEEL, TIME } from "./symbols";

const AXLE: CheckSymbol = { tex: "r", key: "r_axle", unit: "m" };
const WHEEL: CheckSymbol = { tex: "R", key: "R_wheel", unit: "m" };
const BANDS: CheckSymbol = { tex: "L", key: "L_band", unit: "m" };
const STIFF: CheckSymbol = { tex: "s", key: "s_band", unit: "N/m" };
const V_BOTTOM: CheckSymbol = { tex: "v", key: "v_bottom", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  fall_time: {
    tex: String.raw`t = \frac{1}{r}\sqrt{\frac{L\,(2r^2 + R^2)}{g}}`,
    symbols: [TIME, AXLE, BANDS, WHEEL, G],
  },
  pull: {
    tex: String.raw`T = \frac{I\,M g}{M r^2 + I}, \qquad I = \tfrac12 M R^2`,
    symbols: [{ tex: "T", key: "T_pull", unit: "N" }, INERTIA, MASS_WHEEL, G, AXLE, WHEEL],
  },
  back_up: {
    tex: String.raw`M g L = \tfrac12 M v^2 + \tfrac12 I \omega^2 \;\Rightarrow\; h_{\max} = L`,
    symbols: [
      MASS_WHEEL,
      G,
      BANDS,
      V_BOTTOM,
      INERTIA,
      { tex: String.raw`\omega`, key: "omega_spin", unit: "1/s" },
      { tex: String.raw`h_{\max}`, key: "h_top", unit: "m" },
    ],
  },
  jerk_time: {
    tex: String.raw`\Delta t = \frac{T}{2} = \pi\sqrt{\frac{M}{s}}`,
    symbols: [{ tex: String.raw`\Delta t`, key: "dt_jerk", unit: "s" }, MASS_WHEEL, STIFF],
  },
  peak: {
    tex: String.raw`F = M g + s A, \qquad \tfrac12 s A^2 = \tfrac12 M v^2, \qquad v = \sqrt{\frac{2 g L}{1 + I/(M r^2)}}`,
    symbols: [
      { tex: "F", key: "F_band", unit: "N" },
      MASS_WHEEL,
      G,
      STIFF,
      { tex: "A", key: "A_stretch", unit: "m" },
      V_BOTTOM,
      BANDS,
      INERTIA,
      AXLE,
    ],
  },
});
