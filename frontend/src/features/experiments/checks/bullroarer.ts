import { exhibitChecks } from "../check-types";
import cases from "./bullroarer.json";

const TURNS = { tex: "f", key: "bullroarer_f", unit: "1/s" };
const ARM = { tex: "F", key: "bullroarer_F", unit: "1/s" };
const WIDTH = { tex: "W", key: "bullroarer_W", unit: "m" };
const TONE = { tex: "f_T", key: "bullroarer_fT", unit: "Hz" };
const LEVEL = { tex: "L_4", key: "bullroarer_L4", unit: "dB" };

export const CHECKS = exhibitChecks(cases, {
  narrow: {
    tex: String.raw`\begin{gathered} f = 1.6\,\frac{F}{W} - 5 \\[4pt] F = 1.6\ \text{s}^{-1}, \quad W = 0.04\ \text{m} \end{gathered}`,
    symbols: [TURNS, ARM, WIDTH],
  },
  wide: {
    tex: String.raw`\begin{gathered} f = 1.6\,\frac{F}{W} - 5 \\[4pt] F = 1\ \text{s}^{-1}, \quad W = 0.1\ \text{m} \end{gathered}`,
    symbols: [TURNS, ARM, WIDTH],
  },
  drone: {
    tex: String.raw`\begin{gathered} f_T = 2\,\Bigl(1.6\,\frac{F}{W} - 5\Bigr) \\[4pt] F = 1.5\ \text{s}^{-1}, \quad W = 0.06\ \text{m} \end{gathered}`,
    symbols: [TONE, ARM, WIDTH],
  },
  softer: {
    tex: String.raw`L_4 = 72 + 54\,\lg\frac{72}{120}`,
    symbols: [LEVEL],
  },
  held: {
    tex: String.raw`\begin{gathered} N_h = \frac{\alpha\,\rho\,H\,W^4\,\omega_0^2}{8\pi\,\kappa} \\[4pt] \omega_0 = 2\pi \cdot 35\ \text{s}^{-1} \end{gathered}`,
    symbols: [
      { tex: "N_h", key: "bullroarer_Nh" },
      { tex: String.raw`\alpha`, key: "bullroarer_alpha" },
      { tex: String.raw`\rho`, key: "bullroarer_rho", unit: "kg/m³" },
      { tex: "H", key: "bullroarer_H", unit: "m" },
      WIDTH,
      { tex: String.raw`\omega_0`, key: "bullroarer_omega0", unit: "rad/s" },
      { tex: String.raw`\kappa`, key: "bullroarer_kappa", unit: "N·m/rad" },
    ],
  },
  far: {
    tex: String.raw`\begin{gathered} r = 4\ \text{m}\cdot 10^{(L_4 - 26.5)/20} \\[4pt] L_4 = 72 + 54\,\lg\frac{99}{120} \end{gathered}`,
    symbols: [{ tex: "r", key: "bullroarer_r", unit: "m" }, LEVEL],
  },
});
