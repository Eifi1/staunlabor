import { exhibitChecks } from "../check-types";
import cases from "./standup.json";

const HIP = { tex: String.raw`M_{\text{H}}`, key: "standup_hip", unit: "N·m" };
const KNEE = { tex: String.raw`M_{\text{K}}`, key: "standup_knee", unit: "N·m" };
const X = { tex: "x", key: "standup_x", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  joints: {
    tex: String.raw`\frac{M_{\text{H}} + M_{\text{K}}}{M} \approx 1.53\ \text{N·m/kg}`,
    symbols: [HIP, KNEE, { tex: "M", key: "standup_mass", unit: "kg" }],
  },
  young: {
    tex: String.raw`\begin{aligned} x' &= x + v\sqrt{l/g}, \\ x &= -4.0\ \text{cm} \\ v &= 39.9\ \text{cm/s} \end{aligned}`,
    symbols: [
      { tex: "x'", key: "standup_reach", unit: "m" },
      X,
      { tex: "v", key: "standup_speed", unit: "m/s" },
      { tex: "l", key: "standup_height", unit: "m" },
      { tex: "g", key: "standup_g", unit: "m/s²" },
    ],
  },
  standing: {
    tex: String.raw`z - z_{\text{H}} \approx 10\ \text{cm}`,
    symbols: [
      { tex: "z", key: "standup_height", unit: "m" },
      { tex: String.raw`z_{\text{H}}`, key: "standup_hip_height", unit: "m" },
    ],
  },
  enough: {
    tex: String.raw`\sin\theta = \frac{-x_0}{b} = \frac{0.150}{0.2095}`,
    symbols: [
      { tex: String.raw`\theta`, key: "standup_lean", unit: "°" },
      { tex: "x_0", key: "standup_upright", unit: "m" },
      { tex: "b", key: "standup_turn", unit: "m" },
    ],
  },
  swing: {
    tex: String.raw`v = -x\,\sqrt{\frac{g}{l}}`,
    symbols: [
      { tex: "v", key: "standup_speed", unit: "m/s" },
      X,
      { tex: "l", key: "standup_height", unit: "m" },
      { tex: "g", key: "standup_g", unit: "m/s²" },
    ],
  },
  anywhere: {
    tex: String.raw`\begin{aligned} M_{\text{H}} + M_{\text{K}} &= \tfrac12\,g\,\cos\tau \\ &\quad\cdot\left(m_{\text{S}}\,k\right. \\ &\quad\left. + (m_{\text{T}} + m_{\text{L}})\,\ell\right) \end{aligned}`,
    symbols: [
      HIP,
      KNEE,
      { tex: "g", key: "standup_g", unit: "m/s²" },
      { tex: String.raw`\tau`, key: "standup_tau", unit: "°" },
      { tex: String.raw`m_{\text{S}}`, key: "standup_thighs", unit: "kg" },
      { tex: "k", key: "standup_thigh_centre", unit: "m" },
      { tex: String.raw`m_{\text{T}}`, key: "standup_trunk", unit: "kg" },
      { tex: String.raw`m_{\text{L}}`, key: "standup_load", unit: "kg" },
      { tex: String.raw`\ell`, key: "standup_thigh", unit: "m" },
    ],
  },
});
