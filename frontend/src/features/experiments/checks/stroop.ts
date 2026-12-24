import { exhibitChecks } from "../check-types";
import cases from "./stroop.json";

export const CHECKS = exhibitChecks(cases, {
  stroop: {
    tex: String.raw`Z = \frac{t_W - t_Q}{t_Q} = \frac{110.3\ \text{s} - 63.3\ \text{s}}{63.3\ \text{s}}`,
    symbols: [
      { tex: "Z", key: "stroop_Z", unit: "%" },
      { tex: "t_W", key: "stroop_tW", unit: "s" },
      { tex: "t_Q", key: "stroop_tQ", unit: "s" },
    ],
  },
  wrong: {
    tex: String.raw`F = \frac{1 - (p/q)^{M}}{1 - (p/q)^{2M}}, \qquad p = 0.55, \quad q = 0.45, \quad M = 10`,
    symbols: [
      { tex: "F", key: "stroop_F", unit: "%" },
      { tex: "p", key: "stroop_p" },
      { tex: "q", key: "stroop_q" },
      { tex: "M", key: "stroop_M" },
    ],
  },
  time: {
    tex: String.raw`\bar t = t_0 + \Delta t\,\frac{M\,(1 - 2F)}{v_F}, \qquad t_0 = 300\ \text{ms}, \quad \Delta t = 5\ \text{ms}, \quad M = 15, \quad v_F = 0.2`,
    symbols: [
      { tex: String.raw`\bar t`, key: "stroop_tbar", unit: "ms" },
      { tex: "t_0", key: "stroop_t0", unit: "ms" },
      { tex: String.raw`\Delta t`, key: "stroop_dt", unit: "ms" },
      { tex: "M", key: "stroop_M" },
      { tex: "F", key: "stroop_F" },
      { tex: "v_F", key: "stroop_vF" },
    ],
  },
  turn: {
    tex: String.raw`t^* = T\,\ln\frac{w_0\,(v_W + v_F)}{v_F} = 80\ \text{ms}\cdot\ln\frac{0.8 \cdot 0.5}{0.2}`,
    symbols: [
      { tex: "t^*", key: "stroop_turn", unit: "ms" },
      { tex: "T", key: "stroop_T", unit: "ms" },
      { tex: "w_0", key: "stroop_w0" },
      { tex: "v_W", key: "stroop_vW" },
      { tex: "v_F", key: "stroop_vF" },
    ],
  },
  delay: {
    tex: String.raw`D \approx \frac{2\,w_0\,v_W\,T}{v_F} = \frac{2 \cdot 0.8 \cdot 0.3 \cdot 80\ \text{ms}}{0.2}`,
    symbols: [
      { tex: "D", key: "stroop_D", unit: "ms" },
      { tex: "w_0", key: "stroop_w0" },
      { tex: "v_W", key: "stroop_vW" },
      { tex: "T", key: "stroop_T", unit: "ms" },
      { tex: "v_F", key: "stroop_vF" },
    ],
  },
});
