import { exhibitChecks } from "../check-types";
import cases from "./homopolar.json";

export const CHECKS = exhibitChecks(cases, {
  axis: {
    tex: String.raw`B_0 = \frac{\mu_0 M\,l}{2\sqrt{(l/2)^2 + r^2}}, \qquad \mu_0 M = B_r`,
    symbols: [
      { tex: "B_0", key: "homopolar_B0", unit: "T" },
      { tex: String.raw`\mu_0 M = B_r`, key: "homopolar_Br", unit: "T" },
      { tex: "l, r", key: "homopolar_lr", unit: "m" },
    ],
  },
  current: {
    tex: String.raw`I = \frac{V}{r_i + R_m + R_w}, \qquad R_w = \frac{\rho_e\,\ell}{2A}`,
    symbols: [
      { tex: "I", key: "homopolar_I", unit: "A" },
      { tex: "V", key: "homopolar_V", unit: "V" },
      { tex: "r_i, R_m, R_w", key: "homopolar_R", unit: "Ω" },
      { tex: String.raw`\rho_e`, key: "homopolar_rhoe", unit: "Ω·m" },
      { tex: String.raw`\ell`, key: "homopolar_ell", unit: "m" },
      { tex: "A", key: "homopolar_A", unit: "m²" },
    ],
  },
  long_magnet: {
    tex: String.raw`T = \frac{i\,B\,r^2}{2}, \qquad B = B_r`,
    symbols: [
      { tex: "T", key: "homopolar_T", unit: "N·m" },
      { tex: "i", key: "homopolar_I", unit: "A" },
      { tex: "B, B_r", key: "homopolar_B", unit: "T" },
      { tex: "r", key: "homopolar_r", unit: "m" },
    ],
  },
  flux: {
    tex: String.raw`\Phi = \int_0^{r} B_z(\rho, 0)\,2\pi\rho\,\mathrm{d}\rho`,
    symbols: [
      { tex: String.raw`\Phi`, key: "homopolar_Phi", unit: "Wb" },
      { tex: "B_z", key: "homopolar_Bz", unit: "T" },
      { tex: String.raw`\rho`, key: "homopolar_rho", unit: "m" },
      { tex: "r", key: "homopolar_r", unit: "m" },
    ],
  },
  air: {
    tex: String.raw`\tau = 2\Bigl(\int_0^{a} f\,r\,\mathrm{d}r + f(a)\,h\,a + \int_{r_c}^{a} f\,r\,\mathrm{d}r\Bigr), \qquad f = \tfrac12\rho_L\,(\omega r)^2\,C_d\,d`,
    symbols: [
      { tex: String.raw`\tau`, key: "homopolar_tau", unit: "N·m" },
      { tex: "f", key: "homopolar_f", unit: "N/m" },
      { tex: "r, a, r_c", key: "homopolar_radii", unit: "m" },
      { tex: "h", key: "homopolar_h", unit: "m" },
      { tex: String.raw`\rho_L`, key: "homopolar_rhoL", unit: "kg/m³" },
      { tex: String.raw`\omega`, key: "homopolar_omega", unit: "rad/s" },
      { tex: "C_d", key: "homopolar_Cd" },
      { tex: "d", key: "homopolar_d", unit: "m" },
    ],
  },
  spin_up: {
    tex: String.raw`J\,\frac{\mathrm{d}\omega}{\mathrm{d}t} = k\,\frac{V - k\,\omega}{R} - \tau_f - c\,\omega^2, \qquad k = \frac{\Phi}{2\pi}`,
    symbols: [
      { tex: "J", key: "homopolar_J", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "homopolar_omega", unit: "rad/s" },
      { tex: "t", key: "homopolar_t", unit: "s" },
      { tex: "k", key: "homopolar_k", unit: "V·s" },
      { tex: "V", key: "homopolar_V", unit: "V" },
      { tex: "R", key: "homopolar_Rsum", unit: "Ω" },
      { tex: String.raw`\tau_f`, key: "homopolar_tauf", unit: "N·m" },
      { tex: "c", key: "homopolar_c", unit: "N·m·s²" },
    ],
  },
});
