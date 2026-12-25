import { exhibitChecks } from "../check-types";
import cases from "./reactionwheel.json";

const J = { tex: "J", key: "reactionwheel_J", unit: "kg·m²" };
const I = { tex: "I", key: "reactionwheel_I", unit: "kg·m²" };
const MOST = { tex: String.raw`\Omega_\mathrm{max}`, key: "reactionwheel_Omax", unit: "rad/s" };
const LOAD = { tex: "D", key: "reactionwheel_D", unit: "N·m" };
const ANGLE = { tex: String.raw`\theta`, key: "reactionwheel_theta", unit: "rad" };

export const CHECKS = exhibitChecks(cases, {
  momentum: {
    tex: String.raw`\begin{gathered} H = J\,\Omega_\mathrm{max} \\ \Omega_\mathrm{max} = 3000 \cdot \frac{2\pi}{60\ \text{s}} \end{gathered}`,
    symbols: [{ tex: "H", key: "reactionwheel_H", unit: "N·m·s" }, J, MOST],
  },
  turns: {
    tex: String.raw`N = \frac{1}{4} \cdot \frac{I + J}{J}`,
    symbols: [{ tex: "N", key: "reactionwheel_N" }, I, J],
  },
  minute_hand: {
    tex: String.raw`\begin{gathered} T = \frac{\theta}{\omega_\mathrm{max}} + \frac{\omega_\mathrm{max}\,I}{\tau} \\ \omega_\mathrm{max} = \frac{J}{I + J}\,\Omega_\mathrm{max} \end{gathered}`,
    symbols: [
      { tex: "T", key: "reactionwheel_T", unit: "s" },
      ANGLE,
      { tex: String.raw`\omega_\mathrm{max}`, key: "reactionwheel_omax", unit: "rad/s" },
      { tex: String.raw`\tau`, key: "reactionwheel_tau", unit: "N·m" },
      I,
      J,
      MOST,
    ],
  },
  gentle: {
    tex: String.raw`T = 2\,\sqrt{\frac{\theta\,I}{\tau}}`,
    symbols: [
      { tex: "T", key: "reactionwheel_T", unit: "s" },
      ANGLE,
      I,
      { tex: String.raw`\tau`, key: "reactionwheel_tau", unit: "N·m" },
    ],
  },
  saturation: {
    tex: String.raw`t_\mathrm{full} = \frac{J\,\Omega_\mathrm{max}}{D}`,
    symbols: [{ tex: String.raw`t_\mathrm{full}`, key: "reactionwheel_tfull", unit: "s" }, J, MOST, LOAD],
  },
  unloading: {
    tex: String.raw`t_\mathrm{empty} = \frac{J\,\Omega_\mathrm{max}}{U - D}`,
    symbols: [
      { tex: String.raw`t_\mathrm{empty}`, key: "reactionwheel_tempty", unit: "s" },
      J,
      MOST,
      { tex: "U", key: "reactionwheel_U", unit: "N·m" },
      LOAD,
    ],
  },
});
