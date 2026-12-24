import { exhibitChecks } from "../check-types";
import cases from "./inductionhob.json";

export const CHECKS = exhibitChecks(cases, {
  skin: {
    tex: String.raw`\delta = \sqrt{\frac{2\rho}{\omega\,\mu_0\,\mu_r}}`,
    symbols: [
      { tex: String.raw`\delta`, key: "inductionhob_delta", unit: "m" },
      { tex: String.raw`\rho`, key: "inductionhob_rho", unit: "Ω·m" },
      { tex: String.raw`\omega`, key: "inductionhob_omega", unit: "rad/s" },
      { tex: String.raw`\mu_0`, key: "inductionhob_mu0", unit: "T·m/A" },
      { tex: String.raw`\mu_r`, key: "inductionhob_mur" },
    ],
  },
  square: {
    tex: String.raw`R_s = \frac{\rho}{\delta}`,
    symbols: [
      { tex: "R_s", key: "inductionhob_Rs", unit: "Ω" },
      { tex: String.raw`\rho`, key: "inductionhob_rho", unit: "Ω·m" },
      { tex: String.raw`\delta`, key: "inductionhob_delta", unit: "m" },
    ],
  },
  foil: {
    tex: String.raw`R_s = \frac{\rho}{d}`,
    symbols: [
      { tex: "R_s", key: "inductionhob_Rs", unit: "Ω" },
      { tex: String.raw`\rho`, key: "inductionhob_rho", unit: "Ω·m" },
      { tex: "d", key: "inductionhob_d", unit: "m" },
    ],
  },
  coil: {
    tex: String.raw`P = I^2\,\frac{n\,\ell}{n_s\,\sigma\,\pi r_s^2}`,
    symbols: [
      { tex: "P", key: "inductionhob_Pcoil", unit: "W" },
      { tex: "I", key: "inductionhob_I", unit: "A" },
      { tex: "n", key: "inductionhob_n" },
      { tex: String.raw`\ell`, key: "inductionhob_l", unit: "m" },
      { tex: "n_s", key: "inductionhob_ns" },
      { tex: String.raw`\sigma`, key: "inductionhob_sigma", unit: "S/m" },
      { tex: "r_s", key: "inductionhob_rs", unit: "m" },
    ],
  },
  pan: {
    tex: String.raw`\begin{aligned} &R_{\mathrm{pan}} = \mathrm{Re}\; j\omega\mu_0\pi \\ &\quad \cdot \int_0^\infty \varphi\, e^{-2\beta z}\, S^2\, \mathrm{d}\beta \\ &S = \sum_i a_i\,J_1(a_i\beta) \end{aligned}`,
    symbols: [
      { tex: String.raw`R_{\mathrm{pan}}`, key: "inductionhob_Rpan", unit: "Ω" },
      { tex: String.raw`\omega`, key: "inductionhob_omega", unit: "rad/s" },
      { tex: String.raw`\varphi`, key: "inductionhob_phi" },
      { tex: "z", key: "inductionhob_z", unit: "m" },
      { tex: "a_i", key: "inductionhob_ai", unit: "m" },
      { tex: "J_1", key: "inductionhob_J1" },
      { tex: String.raw`\beta`, key: "inductionhob_beta", unit: "1/m" },
    ],
  },
  boil: {
    tex: String.raw`t = \frac{m\,c\,\Delta T}{P}`,
    symbols: [
      { tex: "t", key: "inductionhob_t", unit: "s" },
      { tex: "m", key: "inductionhob_m", unit: "kg" },
      { tex: "c", key: "inductionhob_c", unit: "J/(kg·K)" },
      { tex: String.raw`\Delta T`, key: "inductionhob_dT", unit: "K" },
      { tex: "P", key: "inductionhob_P", unit: "W" },
    ],
  },
});
