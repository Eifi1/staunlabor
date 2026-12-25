import { exhibitChecks } from "../check-types";
import cases from "./wire.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  iapws: {
    tex: String.raw`\frac{p_\text{melt}}{p_t} = 1 + \sum_{i=1}^{3} a_i\left(1 - \theta^{b_i}\right), \quad \theta = \frac{T}{T_t}, \qquad \Delta T = T(p_0) - T(p_0 + \tau), \quad \tau = 6.243\ \text{bar}`,
    symbols: [
      { tex: String.raw`p_\text{melt}`, key: "wire_pmelt", unit: "Pa" },
      { tex: "p_t, T_t", key: "wire_triple" },
      { tex: "a_i, b_i", key: "wire_ab" },
      { tex: "T", key: "wire_T", unit: "K" },
      { tex: String.raw`\Delta T`, key: "wire_dT", unit: "K" },
      { tex: "p_0", key: "wire_p0", unit: "Pa" },
      { tex: String.raw`\tau`, key: "wire_tau", unit: "Pa" },
    ],
  },
  nye: {
    tex: String.raw`v = \frac{2k\,C_0\,f}{\pi a^2\,\ell\,\rho_i\,\mathcal{L}}, \quad k = \frac{k_c + k_i}{2}, \quad C_0 = \frac{T_m\,(\rho_w - \rho_i)}{\rho_i\,\rho_w\,\mathcal{L}}`,
    symbols: [
      { tex: "v", key: "wire_v", unit: "m/s" },
      { tex: "k", key: "wire_k", unit: "W/(m·K)" },
      { tex: "k_c, k_i", key: "wire_kci", unit: "W/(m·K)" },
      { tex: "C_0", key: "wire_C0", unit: "K/Pa" },
      { tex: "f", key: "wire_f", unit: "N" },
      { tex: "a", key: "wire_a", unit: "m" },
      { tex: String.raw`\ell`, key: "wire_ell", unit: "m" },
      { tex: String.raw`\rho_i, \rho_w`, key: "wire_rho", unit: "kg/m³" },
      { tex: String.raw`\mathcal{L}`, key: "wire_L", unit: "J/kg" },
      { tex: "T_m", key: "wire_Tm", unit: "K" },
    ],
  },
  copper_steel: {
    tex: String.raw`\frac{v_1}{v_2} = \frac{k_1 + k_i}{k_2 + k_i}, \qquad k_1 = 401, \quad k_2 = 14.4, \quad k_i = 2.22\ \text{W/(m·K)}`,
    symbols: [
      { tex: "v_1, v_2", key: "wire_v12", unit: "m/s" },
      { tex: "k_1, k_2", key: "wire_k12", unit: "W/(m·K)" },
      { tex: "k_i", key: "wire_ki", unit: "W/(m·K)" },
    ],
  },
  telford: {
    tex: String.raw`P = \frac{F}{2R\,l}, \qquad F = 2.1\ \text{kg} \cdot g, \quad 2R = 0.045\ \text{cm}, \quad l = 1.0\ \text{cm}`,
    symbols: [
      { tex: "P", key: "wire_P", unit: "Pa" },
      { tex: "F", key: "wire_F", unit: "N" },
      { tex: "R", key: "wire_R", unit: "m" },
      { tex: "l", key: "wire_ell", unit: "m" },
      G,
    ],
  },
  transition: {
    tex: String.raw`m = \frac{\tau\,\pi a\,\ell}{g}, \qquad \tau = 10^5\ \text{Pa}, \quad a = 0.25\ \text{mm}, \quad \ell = 0.1\ \text{m}`,
    symbols: [
      { tex: "m", key: "wire_m", unit: "kg" },
      { tex: String.raw`\tau`, key: "wire_tau", unit: "Pa" },
      { tex: "a", key: "wire_a", unit: "m" },
      { tex: String.raw`\ell`, key: "wire_ell", unit: "m" },
      G,
    ],
  },
});
