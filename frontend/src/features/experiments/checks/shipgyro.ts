import { exhibitChecks } from "../check-types";
import cases from "./shipgyro.json";

const SHIP = [
  { tex: String.raw`\tau_0`, key: "shipgyro_tau0", unit: "N·m" },
  { tex: String.raw`\omega`, key: "shipgyro_omega", unit: "1/s" },
  { tex: "I", key: "shipgyro_I", unit: "kg·m²" },
  { tex: "B", key: "shipgyro_B", unit: "N·m·s" },
  { tex: "C", key: "shipgyro_C", unit: "N·m" },
];
const WHEEL = [
  { tex: "K", key: "shipgyro_K", unit: "N·m·s" },
  { tex: "J", key: "shipgyro_J", unit: "kg·m²" },
  { tex: "b", key: "shipgyro_b", unit: "N·m·s" },
  { tex: "c", key: "shipgyro_c", unit: "N·m" },
];

export const CHECKS = exhibitChecks(cases, {
  own_roll: {
    tex: String.raw`T = 2\pi\sqrt{\frac{k^2}{g\,GM}}`,
    symbols: [
      { tex: "T", key: "shipgyro_T", unit: "s" },
      { tex: "k", key: "shipgyro_k", unit: "m" },
      { tex: "g", key: "shipgyro_g", unit: "m/s²" },
      { tex: "GM", key: "shipgyro_GM", unit: "m" },
    ],
  },
  no_wheel: {
    tex: String.raw`\varphi_0 = \tau_0\left|\frac{1}{I s^2 + B s + C}\right|_{s = i\omega}`,
    symbols: [{ tex: String.raw`\varphi_0`, key: "shipgyro_phi0", unit: "°" }, ...SHIP],
  },
  small_roll: {
    tex: String.raw`\begin{aligned} \varphi_0 &= \tau_0\left|\frac{R}{S R + K^2 s^2}\right|_{s = i\omega} \\ S &= I s^2 + B s + C \\ R &= J s^2 + b s + c \end{aligned}`,
    symbols: [{ tex: String.raw`\varphi_0`, key: "shipgyro_phi0", unit: "°" }, ...SHIP, ...WHEEL],
  },
  small_tip: {
    tex: String.raw`\begin{aligned} \alpha_0 &= \tau_0\left|\frac{K s}{S R + K^2 s^2}\right|_{s = i\omega} \\ S &= I s^2 + B s + C \\ R &= J s^2 + b s + c \end{aligned}`,
    symbols: [{ tex: String.raw`\alpha_0`, key: "shipgyro_alpha0", unit: "°" }, ...SHIP, ...WHEEL],
  },
  torque: {
    tex: String.raw`\tau = K\,\frac{\tau'}{K'}`,
    symbols: [
      { tex: String.raw`\tau`, key: "shipgyro_tau", unit: "N·m" },
      { tex: "K", key: "shipgyro_K", unit: "N·m·s" },
      { tex: String.raw`\tau'`, key: "shipgyro_tau_small", unit: "N·m" },
      { tex: "K'", key: "shipgyro_K_small", unit: "N·m·s" },
    ],
  },
  part_speed: {
    tex: String.raw`K = K_1\,\frac{n}{n_1}`,
    symbols: [
      { tex: "K", key: "shipgyro_K", unit: "N·m·s" },
      { tex: "K_1", key: "shipgyro_K1", unit: "N·m·s" },
      { tex: "n", key: "shipgyro_n", unit: "1/min" },
      { tex: "n_1", key: "shipgyro_n1", unit: "1/min" },
    ],
  },
});
