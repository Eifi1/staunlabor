import { exhibitChecks } from "../check-types";
import cases from "./glassbreak.json";

const F_OWN = { tex: "f", key: "glassbreak_f", unit: "Hz" };
const QUALITY = { tex: "Q", key: "glassbreak_Q" };
const YOUNG = { tex: "E", key: "glassbreak_E", unit: "Pa" };
const WALL = { tex: "a", key: "glassbreak_a", unit: "m" };
const RADIUS = { tex: "R", key: "glassbreak_R", unit: "m" };
const SWING = { tex: "A", key: "glassbreak_A", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  note: {
    tex: String.raw`\begin{gathered} f = \frac{1}{12\pi}\sqrt{\frac{3E}{\rho}}\;\frac{a}{R^2}\,\sqrt{k} \\ k = \frac{9 + (R/H)^4}{1.25} \end{gathered}`,
    symbols: [
      F_OWN,
      YOUNG,
      { tex: String.raw`\rho`, key: "glassbreak_rho", unit: "kg/m³" },
      WALL,
      RADIUS,
      { tex: "H", key: "glassbreak_H", unit: "m" },
      { tex: "k", key: "glassbreak_k" },
    ],
  },
  width: {
    tex: String.raw`\Delta f = \frac{f}{Q}`,
    symbols: [{ tex: String.raw`\Delta f`, key: "glassbreak_width", unit: "Hz" }, F_OWN, QUALITY],
  },
  ring: {
    tex: String.raw`\tau = \frac{Q}{\pi f}`,
    symbols: [{ tex: String.raw`\tau`, key: "glassbreak_tau", unit: "s" }, QUALITY, F_OWN],
  },
  voice: {
    tex: String.raw`s_2 = s_1\cdot 10^{(L_2 - L_1)/20}`,
    symbols: [
      { tex: "s_1, s_2", key: "glassbreak_s", unit: "mm" },
      { tex: "L_1, L_2", key: "glassbreak_L", unit: "dB" },
    ],
  },
  bend: {
    tex: String.raw`\sigma = E\,\frac{a}{2}\cdot\frac{3A}{R^2}`,
    symbols: [{ tex: String.raw`\sigma`, key: "glassbreak_sigma", unit: "Pa" }, YOUNG, WALL, SWING, RADIUS],
  },
  scratch: {
    tex: String.raw`\sigma_\mathrm{B} = \frac{K}{1.122\,\sqrt{\pi c}}`,
    symbols: [
      { tex: String.raw`\sigma_\mathrm{B}`, key: "glassbreak_sigmaB", unit: "Pa" },
      { tex: "K", key: "glassbreak_K", unit: "Pa·√m" },
      { tex: "c", key: "glassbreak_c", unit: "m" },
    ],
  },
});
