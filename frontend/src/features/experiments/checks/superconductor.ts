import { exhibitChecks } from "../check-types";
import cases from "./superconductor.json";

export const CHECKS = exhibitChecks(cases, {
  dipoles: {
    tex: String.raw`F = \frac{3\mu_0\,\mu^2}{2\pi\,(2z)^4}, \qquad \mu = \frac{B_r\,V}{\mu_0}`,
    symbols: [
      { tex: "F", key: "superconductor_F", unit: "N" },
      { tex: String.raw`\mu`, key: "superconductor_mu", unit: "A·m²" },
      { tex: "z", key: "superconductor_z", unit: "m" },
      { tex: String.raw`\mu_0`, key: "superconductor_mu0", unit: "N/A²" },
      { tex: "B_r", key: "superconductor_Br", unit: "T" },
      { tex: "V", key: "superconductor_V", unit: "m³" },
    ],
  },
  hold: {
    tex: String.raw`F_z(z_1) = 6\mu^2\left[(2z_1)^{-4} - (z_1 + z_0)^{-4}\right], \qquad m_{\max} = \frac{1}{g}\,\max_{z_1 > z_0}\left(-F_z\right)`,
    symbols: [
      { tex: "F_z", key: "superconductor_Fz", unit: "dyn" },
      { tex: String.raw`\mu`, key: "superconductor_mu", unit: "G·cm³" },
      { tex: "z_1", key: "superconductor_z", unit: "cm" },
      { tex: "z_0", key: "superconductor_z0", unit: "cm" },
      { tex: String.raw`m_{\max}`, key: "superconductor_mmax", unit: "g" },
      { tex: "g", key: "superconductor_g", unit: "cm/s²" },
    ],
  },
  frequency: {
    tex: String.raw`\omega_0 = \mu\sqrt{\frac{k_0}{m\,z_0^5}}, \qquad k_0 = \tfrac34, \qquad f = \frac{\omega_0}{2\pi}`,
    symbols: [
      { tex: String.raw`\omega_0`, key: "superconductor_omega0", unit: "1/s" },
      { tex: String.raw`\mu`, key: "superconductor_mu", unit: "G·cm³" },
      { tex: "k_0", key: "superconductor_k0" },
      { tex: "m", key: "superconductor_m", unit: "g" },
      { tex: "z_0", key: "superconductor_z0", unit: "cm" },
      { tex: "f", key: "superconductor_f", unit: "Hz" },
    ],
  },
  cold: {
    tex: String.raw`\Delta T = T_c - T_{\mathrm{N_2}} = 93\ \text{K} - 77\ \text{K} = 16\ \text{K}`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "superconductor_dT", unit: "K" },
      { tex: "T_c", key: "superconductor_Tc", unit: "K" },
      { tex: String.raw`T_{\mathrm{N_2}}`, key: "superconductor_TN2", unit: "K" },
    ],
  },
  floating: {
    tex: String.raw`F_z(z) = m\,g, \qquad h = z - \tfrac{H}{2}`,
    symbols: [
      { tex: "F_z", key: "superconductor_Fz", unit: "N" },
      { tex: "z", key: "superconductor_z", unit: "mm" },
      { tex: "m", key: "superconductor_m", unit: "kg" },
      { tex: "g", key: "superconductor_g", unit: "m/s²" },
      { tex: "h", key: "superconductor_h", unit: "mm" },
      { tex: "H", key: "superconductor_H", unit: "mm" },
    ],
  },
  bounce: {
    tex: String.raw`F_z(z) = -m\,g, \qquad k = -\frac{F_z(z + \delta) - F_z(z - \delta)}{2\delta}, \qquad f = \frac{1}{2\pi}\sqrt{\frac{k}{m}}`,
    symbols: [
      { tex: "F_z", key: "superconductor_Fz", unit: "N" },
      { tex: "z", key: "superconductor_z", unit: "m" },
      { tex: "m", key: "superconductor_m", unit: "kg" },
      { tex: "g", key: "superconductor_g", unit: "m/s²" },
      { tex: "k", key: "superconductor_k", unit: "N/m" },
      { tex: String.raw`\delta`, key: "superconductor_delta", unit: "m" },
      { tex: "f", key: "superconductor_f", unit: "Hz" },
    ],
  },
});
