import { exhibitChecks } from "../check-types";
import cases from "./acoustic.json";

export const CHECKS = exhibitChecks(cases, {
  spacing: {
    tex: String.raw`\frac{\lambda}{2} = \frac{c_\text{air}}{2f}, \quad c_\text{air} = \sqrt{\gamma R_* T}, \qquad z_n = \frac{n\lambda}{2} + \frac{\lambda}{4}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "acoustic_lambda", unit: "m" },
      { tex: String.raw`c_\text{air}`, key: "acoustic_c", unit: "m/s" },
      { tex: "f", key: "acoustic_f", unit: "Hz" },
      { tex: String.raw`\gamma`, key: "acoustic_gamma" },
      { tex: "R_*", key: "acoustic_Rstar", unit: "J/(kg·K)" },
      { tex: "T", key: "acoustic_T", unit: "K" },
      { tex: "z_n", key: "acoustic_zn", unit: "m" },
    ],
  },
  review: {
    tex: String.raw`p_0^\text{min} = \sqrt{\frac{8\rho_0\rho_p c_0^2\,g}{5k}}, \qquad k = \frac{2\pi f}{c_0}`,
    symbols: [
      { tex: String.raw`p_0^\text{min}`, key: "acoustic_pmin", unit: "Pa" },
      { tex: String.raw`\rho_0`, key: "acoustic_rho0", unit: "kg/m³" },
      { tex: String.raw`\rho_p`, key: "acoustic_rhop", unit: "kg/m³" },
      { tex: "c_0", key: "acoustic_c", unit: "m/s" },
      { tex: "g", key: "acoustic_g", unit: "m/s²" },
      { tex: "k", key: "acoustic_k", unit: "1/m" },
      { tex: "f", key: "acoustic_f", unit: "Hz" },
    ],
  },
  push: {
    tex: String.raw`U = \frac{4\pi}{3}a^3\left[f_1\,\tfrac{1}{2}\kappa_0\langle p_\text{in}^2\rangle - f_2\,\tfrac{3}{4}\rho_0\langle v_\text{in}^2\rangle\right], \qquad F = -\partial_z U = 4\pi\Phi\,k a^3 E_\text{ac}\sin(2kz)`,
    symbols: [
      { tex: "U", key: "acoustic_U", unit: "J" },
      { tex: "a", key: "acoustic_a", unit: "m" },
      { tex: "f_1, f_2", key: "acoustic_f12" },
      { tex: String.raw`\kappa_0`, key: "acoustic_kappa0", unit: "1/Pa" },
      {
        tex: String.raw`\langle p_\text{in}^2\rangle, \langle v_\text{in}^2\rangle`,
        key: "acoustic_means",
        unit: "Pa², m²/s²",
      },
      { tex: String.raw`\rho_0`, key: "acoustic_rho0", unit: "kg/m³" },
      { tex: "F", key: "acoustic_F", unit: "N" },
      { tex: String.raw`\Phi`, key: "acoustic_Phi" },
      { tex: "k", key: "acoustic_k", unit: "1/m" },
      { tex: String.raw`E_\text{ac}`, key: "acoustic_Eac", unit: "J/m³" },
    ],
  },
  sag: {
    tex: String.raw`\Delta z = \frac{mg}{K} = \frac{4\rho_0\rho_p c_0^2\,g}{5k^2 p_0^2}`,
    symbols: [
      { tex: String.raw`\Delta z`, key: "acoustic_dz", unit: "m" },
      { tex: "m, K", key: "acoustic_mK", unit: "kg, N/m" },
      { tex: String.raw`\rho_0`, key: "acoustic_rho0", unit: "kg/m³" },
      { tex: String.raw`\rho_p`, key: "acoustic_rhop", unit: "kg/m³" },
      { tex: "c_0", key: "acoustic_c", unit: "m/s" },
      { tex: "g", key: "acoustic_g", unit: "m/s²" },
      { tex: "k", key: "acoustic_k", unit: "1/m" },
      { tex: "p_0", key: "acoustic_pa", unit: "Pa" },
    ],
  },
  tremble: {
    tex: String.raw`\Omega = \sqrt{\frac{K}{m}} = \sqrt{\frac{5k^2 p_0^2}{4\rho_0\rho_p c_0^2}}, \qquad f = \frac{\Omega}{2\pi}`,
    symbols: [
      { tex: String.raw`\Omega`, key: "acoustic_Omega", unit: "1/s" },
      { tex: "m, K", key: "acoustic_mK", unit: "kg, N/m" },
      { tex: "k", key: "acoustic_k", unit: "1/m" },
      { tex: "p_0", key: "acoustic_pa", unit: "Pa" },
      { tex: String.raw`\rho_0`, key: "acoustic_rho0", unit: "kg/m³" },
      { tex: String.raw`\rho_p`, key: "acoustic_rhop", unit: "kg/m³" },
      { tex: "c_0", key: "acoustic_c", unit: "m/s" },
    ],
  },
  edge: {
    tex: String.raw`\sin(2k\delta) = \frac{W}{F_\text{max}} \to 1: \qquad \delta = \frac{\pi}{4k} = \frac{\lambda}{8}`,
    symbols: [
      { tex: String.raw`\delta`, key: "acoustic_delta", unit: "m" },
      { tex: String.raw`W/F_\text{max}`, key: "acoustic_WF" },
      { tex: "k", key: "acoustic_k", unit: "1/m" },
      { tex: String.raw`\lambda`, key: "acoustic_lambda", unit: "m" },
    ],
  },
});
