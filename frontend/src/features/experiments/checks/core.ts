import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./core.json";

/** How long a wave takes through the earth's layers, and how far away it comes up. */
const CORE_TIME: CheckSymbol[] = [
  { tex: "T", key: "core_T", unit: "s" },
  { tex: "r", key: "core_r", unit: "km" },
  { tex: "R", key: "core_R", unit: "km" },
  { tex: "r_t", key: "core_rt", unit: "km" },
  { tex: "u", key: "core_u", unit: "s" },
  { tex: "p", key: "core_p", unit: "s" },
];
const CORE_D: CheckSymbol = { tex: String.raw`\Delta`, key: "core_D", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`T = 2 \int_{r_t}^{R} \frac{u^2}{r\,\sqrt{u^2 - p^2}}\,dr, \quad u = \frac{r}{v_P}, \qquad \Delta(p) = 90^\circ`,
    symbols: [...CORE_TIME, { tex: "v_P", key: "core_vP", unit: "km/s" }, CORE_D],
  },
  shear: {
    tex: String.raw`T = 2 \int_{r_t}^{R} \frac{u^2}{r\,\sqrt{u^2 - p^2}}\,dr, \quad u = \frac{r}{v_S}, \qquad \Delta(p) = 90^\circ`,
    symbols: [...CORE_TIME, { tex: "v_S", key: "core_vS", unit: "km/s" }, CORE_D],
  },
  through: {
    tex: String.raw`T = 2 \int_{0}^{R} \frac{dr}{v_P}`,
    symbols: [
      { tex: "T", key: "core_T", unit: "s" },
      { tex: "r", key: "core_r", unit: "km" },
      { tex: "R", key: "core_R", unit: "km" },
      { tex: "v_P", key: "core_vP", unit: "km/s" },
    ],
  },
  ring: {
    tex: String.raw`\Delta_2 = \min_{p}\, \Delta(p)`,
    symbols: [{ tex: String.raw`\Delta_2`, key: "core_D2", unit: "°" }, CORE_D, { tex: "p", key: "core_p", unit: "s" }],
  },
  sketch_near: {
    tex: String.raw`\Delta_1 = 2 \arccos\frac{r_K}{R} = 2 \arccos\frac{5}{9}`,
    symbols: [
      { tex: String.raw`\Delta_1`, key: "core_D1", unit: "°" },
      { tex: "r_K", key: "core_rK", unit: "km" },
      { tex: "R", key: "core_R", unit: "km" },
    ],
  },
  sketch_far: {
    tex: String.raw`\Delta_2 = \min_{\alpha}\,\bigl[180^\circ + 2\,(\beta - \alpha - \gamma)\bigr], \quad \sin\beta = \tfrac{9}{5}\sin\alpha, \quad \sin\gamma = \tfrac{8}{10}\sin\beta`,
    symbols: [
      { tex: String.raw`\Delta_2`, key: "core_D2", unit: "°" },
      { tex: String.raw`\alpha`, key: "core_alpha", unit: "°" },
      { tex: String.raw`\beta`, key: "core_beta", unit: "°" },
      { tex: String.raw`\gamma`, key: "core_gamma", unit: "°" },
    ],
  },
});
