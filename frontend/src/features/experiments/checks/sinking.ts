import { exhibitChecks } from "../check-types";
import cases from "./sinking.json";

export const CHECKS = exhibitChecks(cases, {
  specific_force: {
    tex: "f = g - a",
    symbols: [
      { tex: "f", key: "sinking_f", unit: "m/s²" },
      { tex: "g", key: "sinking_g", unit: "m/s²" },
      { tex: "a", key: "sinking_a", unit: "m/s²" },
    ],
  },
  threshold: {
    tex: String.raw`|a| \ge a_s \;\Rightarrow\; \hat a = a, \qquad |a| < a_s \;\Rightarrow\; \hat a = 0`,
    symbols: [
      { tex: "a", key: "sinking_a", unit: "m/s²" },
      { tex: "a_s", key: "sinking_as", unit: "m/s²" },
      { tex: String.raw`\hat a`, key: "sinking_ahat", unit: "m/s²" },
    ],
  },
  leak: {
    tex: String.raw`\tau = \frac{\Delta t}{\ln(\hat v_1/\hat v_2)}`,
    symbols: [
      { tex: String.raw`\tau`, key: "sinking_tau", unit: "s" },
      { tex: String.raw`\Delta t`, key: "sinking_dt", unit: "s" },
      { tex: String.raw`\hat v_1, \hat v_2`, key: "sinking_v12", unit: "m/s" },
    ],
  },
  start: {
    tex: String.raw`\hat v_\text{start} = a\,\tau\left(1 - e^{-t_a/\tau}\right), \qquad t_a = \frac{v_{\max}}{a}`,
    symbols: [
      { tex: String.raw`\hat v_\text{start}`, key: "sinking_vstart", unit: "m/s" },
      { tex: "a", key: "sinking_a", unit: "m/s²" },
      { tex: String.raw`\tau`, key: "sinking_tau", unit: "s" },
      { tex: "t_a", key: "sinking_ta", unit: "s" },
      { tex: String.raw`v_{\max}`, key: "sinking_vmax", unit: "m/s" },
    ],
  },
  stop: {
    tex: String.raw`\hat v_\text{stop} = \hat v_\text{start}\left(1 - e^{-(t_c + t_a)/\tau}\right), \qquad t_c = \frac{H - v_{\max}^2/a}{v_{\max}}`,
    symbols: [
      { tex: String.raw`\hat v_\text{stop}`, key: "sinking_vstop", unit: "m/s" },
      { tex: String.raw`\hat v_\text{start}`, key: "sinking_vstart", unit: "m/s" },
      { tex: "t_c", key: "sinking_tc", unit: "s" },
      { tex: "t_a", key: "sinking_ta", unit: "s" },
      { tex: String.raw`\tau`, key: "sinking_tau", unit: "s" },
      { tex: "H", key: "sinking_H", unit: "m" },
      { tex: String.raw`v_{\max}`, key: "sinking_vmax", unit: "m/s" },
      { tex: "a", key: "sinking_a", unit: "m/s²" },
    ],
  },
});
