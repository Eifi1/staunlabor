import { exhibitChecks } from "../check-types";
import cases from "./forceplate.json";

const g = { tex: "g", key: "forceplate_g", unit: "m/s²" };
const m = { tex: "m", key: "forceplate_m", unit: "kg" };
const F = { tex: "F", key: "forceplate_F", unit: "N" };
const v = { tex: "v", key: "forceplate_v", unit: "m/s" };
const h = { tex: "h", key: "forceplate_h", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  impulse: {
    tex: String.raw`J = m\,v, \qquad m = 70\ \text{kg}`,
    symbols: [{ tex: "J", key: "forceplate_J", unit: "N·s" }, m, v],
  },
  airborne: {
    tex: String.raw`t = \frac{2v}{g}`,
    symbols: [{ tex: "t", key: "forceplate_t", unit: "s" }, v, g],
  },
  down: {
    tex: String.raw`T = T_1 + T_2`,
    symbols: [
      { tex: "T", key: "forceplate_down", unit: "s" },
      { tex: "T_1", key: "forceplate_T1", unit: "s" },
      { tex: "T_2", key: "forceplate_T2", unit: "s" },
    ],
  },
  clock: {
    tex: String.raw`\Delta h = \frac{g\,t^2}{8} - h`,
    symbols: [
      { tex: String.raw`\Delta h`, key: "forceplate_dh", unit: "m" },
      { tex: "t", key: "forceplate_t", unit: "s" },
      h,
      g,
    ],
  },
  work: {
    tex: String.raw`m\,g\,h = \int_0^{T_3} (F - m g)\,v\,\mathrm{d}t`,
    symbols: [
      h,
      F,
      { tex: "v", key: "forceplate_vt", unit: "m/s" },
      { tex: "T_3", key: "forceplate_T3", unit: "s" },
      m,
      g,
    ],
  },
  mean: {
    tex: String.raw`\bar M = \frac{1}{g\,T}\int_0^{T} F\,\mathrm{d}t = m`,
    symbols: [
      { tex: String.raw`\bar M`, key: "forceplate_mean", unit: "kg" },
      F,
      { tex: "T", key: "forceplate_whole", unit: "s" },
      m,
      g,
    ],
  },
});
