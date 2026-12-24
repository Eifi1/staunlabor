import { exhibitChecks } from "../check-types";
import cases from "./vacuum.json";

export const CHECKS = exhibitChecks(cases, {
  twenty_db: {
    tex: String.raw`L = 10\,\lg\!\left(\frac{z}{z_0}\cdot\frac{\tau}{\tau_0}\right) \approx 20\,\lg\frac{p}{p_0}, \qquad p = \frac{p_0}{10}`,
    symbols: [
      { tex: "L", key: "vacuum_L", unit: "dB" },
      { tex: "z, z_0", key: "vacuum_z", unit: "Pa·s/m" },
      { tex: String.raw`\tau, \tau_0`, key: "vacuum_tau" },
      { tex: "p", key: "vacuum_p", unit: "Pa" },
      { tex: "p_0", key: "vacuum_p0", unit: "Pa" },
    ],
  },
  hauksbee: {
    tex: String.raw`r = r_0\,\frac{p}{p_0}, \qquad r_0 = 30\ \text{yd}, \quad p = \frac{p_0}{3}`,
    symbols: [
      { tex: "r", key: "vacuum_r", unit: "m" },
      { tex: "r_0", key: "vacuum_r0", unit: "m" },
      { tex: "p", key: "vacuum_p", unit: "Pa" },
      { tex: "p_0", key: "vacuum_p0", unit: "Pa" },
    ],
  },
  glass: {
    tex: String.raw`TL = 10\,\lg\!\left[1 + \left(\frac{M\omega}{2\rho c}\right)^2\right], \qquad M = 2520\ \text{kg/m}^3 \cdot 6\ \text{mm}, \quad \omega = 2\pi \cdot 2000\ \text{Hz}`,
    symbols: [
      { tex: "TL", key: "vacuum_TL", unit: "dB" },
      { tex: "M", key: "vacuum_M", unit: "kg/m²" },
      { tex: String.raw`\omega`, key: "vacuum_omega", unit: "1/s" },
      { tex: String.raw`\rho c`, key: "vacuum_rhoc", unit: "Pa·s/m" },
    ],
  },
  free_path: {
    tex: String.raw`\ell = \frac{\mu}{p}\sqrt{\frac{\pi R_s T}{2}}, \qquad p = 101\,325\ \text{Pa}, \quad T = 293.15\ \text{K}`,
    symbols: [
      { tex: String.raw`\ell`, key: "vacuum_ell", unit: "m" },
      { tex: String.raw`\mu`, key: "vacuum_mu", unit: "Pa·s" },
      { tex: "p", key: "vacuum_p", unit: "Pa" },
      { tex: "R_s", key: "vacuum_Rs", unit: "J/(kg·K)" },
      { tex: "T", key: "vacuum_T", unit: "K" },
    ],
  },
  transition: {
    tex: String.raw`\Delta L = 8.686 \cdot 1.84\cdot 10^{-11}\,\frac{p_r}{p}\,f^2\,d, \qquad p = 10\,\mu\,\omega, \quad f = 2000\ \text{Hz}, \quad d = 0.1\ \text{m}`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "vacuum_dL", unit: "dB" },
      { tex: "p_r", key: "vacuum_pr", unit: "Pa" },
      { tex: "p", key: "vacuum_p", unit: "Pa" },
      { tex: "f", key: "vacuum_f", unit: "Hz" },
      { tex: "d", key: "vacuum_d", unit: "m" },
      { tex: String.raw`\mu`, key: "vacuum_mu", unit: "Pa·s" },
      { tex: String.raw`\omega`, key: "vacuum_omega", unit: "1/s" },
    ],
  },
  pad: {
    tex: String.raw`\alpha_4 = \sqrt{\frac{1 + 4D^2\eta^2}{(1 - \eta^2)^2 + 4D^2\eta^2}}, \quad L = 20\,\lg\alpha_4, \qquad \eta = \frac{2000}{25}, \quad D = 0.1`,
    symbols: [
      { tex: String.raw`\alpha_4`, key: "vacuum_alpha4" },
      { tex: "L", key: "vacuum_L", unit: "dB" },
      { tex: String.raw`\eta`, key: "vacuum_eta" },
      { tex: "D", key: "vacuum_D" },
    ],
  },
});
