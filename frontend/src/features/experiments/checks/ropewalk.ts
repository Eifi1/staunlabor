import { exhibitChecks } from "../check-types";
import cases from "./ropewalk.json";

export const CHECKS = exhibitChecks(cases, {
  alone: {
    tex: String.raw`T = \sqrt{\frac{I}{G}}`,
    symbols: [
      { tex: "T", key: "ropewalk_T", unit: "s" },
      { tex: "I", key: "ropewalk_I", unit: "kg·m²" },
      { tex: "G", key: "ropewalk_G", unit: "N·m" },
    ],
  },
  pole: {
    tex: String.raw`T = \sqrt{\frac{I_\text{K} + m\,(L^2/12 + h^2)}{g\,(M + m)\,h}}`,
    symbols: [
      { tex: "T", key: "ropewalk_T", unit: "s" },
      { tex: String.raw`I_\text{K}`, key: "ropewalk_IK", unit: "kg·m²" },
      { tex: "M", key: "ropewalk_M", unit: "kg" },
      { tex: "m", key: "ropewalk_m", unit: "kg" },
      { tex: "L", key: "ropewalk_L", unit: "m" },
      { tex: "h", key: "ropewalk_h", unit: "m" },
      { tex: "g", key: "ropewalk_g", unit: "m/s²" },
    ],
  },
  latest: {
    tex: String.raw`\tau_\text{max} = \frac{1}{\pi\sqrt{2}} \cdot 2\pi\sqrt{\frac{I}{G}}`,
    symbols: [
      { tex: String.raw`\tau_\text{max}`, key: "ropewalk_taumax", unit: "s" },
      { tex: "I", key: "ropewalk_I", unit: "kg·m²" },
      { tex: "G", key: "ropewalk_G", unit: "N·m" },
    ],
  },
  misjudge: {
    tex: String.raw`\begin{gathered} \frac{\tau}{T} = \frac{0.31\ \text{s}}{\sqrt{2\,\ell/(3g)}} \\ \ell = 1.665\ \text{m} \end{gathered}`,
    symbols: [
      { tex: String.raw`\tau`, key: "ropewalk_tau", unit: "s" },
      { tex: "T", key: "ropewalk_T", unit: "s" },
      { tex: String.raw`\ell`, key: "ropewalk_ell", unit: "m" },
      { tex: "g", key: "ropewalk_g", unit: "m/s²" },
    ],
  },
  fall: {
    tex: String.raw`\ddot\theta = \frac{G}{I}\,\sin\theta, \qquad 1^\circ \to 30^\circ`,
    symbols: [
      { tex: String.raw`\theta`, key: "ropewalk_theta", unit: "rad" },
      { tex: "I", key: "ropewalk_I", unit: "kg·m²" },
      { tex: "G", key: "ropewalk_G", unit: "N·m" },
    ],
  },
  droop: {
    tex: String.raw`\begin{gathered} I = I_\text{K} + \sum \Delta m\,(x^2 + y^2) \\ y = h - s\left(\frac{2x}{L}\right)^2 \end{gathered}`,
    symbols: [
      { tex: "I", key: "ropewalk_I", unit: "kg·m²" },
      { tex: String.raw`I_\text{K}`, key: "ropewalk_IK", unit: "kg·m²" },
      { tex: String.raw`\Delta m`, key: "ropewalk_dm", unit: "kg" },
      { tex: "x,\\ y", key: "ropewalk_xy", unit: "m" },
      { tex: "h", key: "ropewalk_h", unit: "m" },
      { tex: "s", key: "ropewalk_s", unit: "m" },
      { tex: "L", key: "ropewalk_L", unit: "m" },
    ],
  },
});
