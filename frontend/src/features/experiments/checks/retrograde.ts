import { exhibitChecks } from "../check-types";
import cases from "./retrograde.json";

export const CHECKS = exhibitChecks(cases, {
  synodic: {
    tex: String.raw`\frac{1}{S} = \frac{1}{T_E} - \frac{1}{T_M}`,
    symbols: [
      { tex: "S", key: "retrograde_S", unit: "d" },
      { tex: "T_E", key: "retrograde_TE", unit: "d" },
      { tex: "T_M", key: "retrograde_TM", unit: "d" },
    ],
  },
  standstill: {
    tex: String.raw`\begin{gathered} \tan\varepsilon = \frac{a}{\sqrt{1 + a}} \\[4pt] a = 1.5237 \end{gathered}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "retrograde_eps", unit: "°" },
      { tex: "a", key: "retrograde_a" },
    ],
  },
  ten_weeks: {
    tex: String.raw`\begin{gathered} \Delta t = \frac{\theta}{180°}\,S \\[4pt] \cos\theta = \frac{\sqrt{a}}{a - \sqrt{a} + 1} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "retrograde_dt", unit: "d" },
      { tex: String.raw`\theta`, key: "retrograde_theta", unit: "°" },
      { tex: "S", key: "retrograde_S", unit: "d" },
      { tex: "a", key: "retrograde_a" },
    ],
  },
  opposition: {
    tex: String.raw`L_E(t) = L_M(t)`,
    symbols: [
      { tex: "t", key: "retrograde_t", unit: "d" },
      { tex: "L_E", key: "retrograde_LE", unit: "°" },
      { tex: "L_M", key: "retrograde_LM", unit: "°" },
    ],
  },
  nearest: {
    tex: String.raw`d = \left|\vec{P} - \vec{E}\right|`,
    symbols: [
      { tex: "d", key: "retrograde_d", unit: "au" },
      { tex: String.raw`\vec{P}`, key: "retrograde_P", unit: "au" },
      { tex: String.raw`\vec{E}`, key: "retrograde_E", unit: "au" },
    ],
  },
  way_back: {
    tex: String.raw`\begin{aligned} \tan\lambda\,\cos\alpha = {} & \sin\alpha\,\cos\varepsilon_0 \\ & {} + \tan\delta\,\sin\varepsilon_0 \end{aligned}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "retrograde_lambda", unit: "°" },
      { tex: String.raw`\alpha`, key: "retrograde_alpha", unit: "°" },
      { tex: String.raw`\delta`, key: "retrograde_delta", unit: "°" },
      { tex: String.raw`\varepsilon_0`, key: "retrograde_tilt", unit: "°" },
    ],
  },
});
