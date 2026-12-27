import { exhibitChecks } from "../check-types";
import cases from "./neptune.json";

const T = { tex: "P", key: "neptune_P", unit: "a" };
const T_FAR = { tex: "P'", key: "neptune_P_far", unit: "a" };
const A = { tex: "a", key: "neptune_a", unit: "au" };
const A_FAR = { tex: "a'", key: "neptune_a_far", unit: "au" };
const U = { tex: "u_i", key: "neptune_u", unit: "″" };
const B = { tex: "b_i", key: "neptune_b", unit: "″" };
const M = { tex: "m", key: "neptune_m", unit: "M⊕" };
const L = { tex: String.raw`\lambda`, key: "neptune_lambda", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  period: {
    tex: String.raw`P' = P\left(\frac{a'}{a}\right)^{3/2}`,
    symbols: [T_FAR, T, A_FAR, A],
  },
  direction: {
    tex: String.raw`\sum \bigl(u_i - m\,b_i(\lambda)\bigr)^2 \to \min`,
    symbols: [L, U, M, B],
  },
  mass: {
    tex: String.raw`m = \frac{\sum u_i\,b_i}{\sum b_i^2}`,
    symbols: [M, U, B],
  },
  swing: {
    tex: String.raw`\Delta = -\gamma\,\sin 2\psi + \dots`,
    symbols: [
      { tex: String.raw`\gamma`, key: "neptune_gamma", unit: "″" },
      { tex: String.raw`\Delta`, key: "neptune_Delta", unit: "″" },
      { tex: String.raw`\psi`, key: "neptune_psi", unit: "°" },
    ],
  },
  meets: {
    tex: String.raw`\begin{aligned} \frac{1}{S} &= \frac{1}{P} - \frac{1}{P'} \\ P' &= P\left(\frac{a'}{a}\right)^{3/2} \end{aligned}`,
    symbols: [{ tex: "S", key: "neptune_S", unit: "a" }, T, T_FAR, A_FAR, A],
  },
  pull: {
    tex: String.raw`\frac{F}{F_\odot} = \frac{m}{M_\odot}\left(\frac{a}{a' - a}\right)^{2}`,
    symbols: [
      { tex: String.raw`F/F_\odot`, key: "neptune_ratio", unit: "ppm" },
      M,
      { tex: String.raw`M_\odot`, key: "neptune_sun", unit: "M⊕" },
      A,
      A_FAR,
    ],
  },
});
