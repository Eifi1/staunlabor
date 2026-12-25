import { exhibitChecks } from "../check-types";
import cases from "./hubble.json";

export const CHECKS = exhibitChecks(cases, {
  far: {
    tex: String.raw`v = K\,d, \qquad K = 500\ \text{km/s/Mpc}, \quad d = 7.8\ \text{Mpc}`,
    symbols: [
      { tex: "v", key: "hubble_v", unit: "km/s" },
      { tex: "K", key: "hubble_K", unit: "km/s/Mpc" },
      { tex: "d", key: "hubble_d", unit: "Mpc" },
    ],
  },
  table: {
    tex: String.raw`K = \frac{\sum_i v_i\,d_i}{\sum_i d_i^2}`,
    symbols: [
      { tex: "K", key: "hubble_K", unit: "km/s/Mpc" },
      { tex: "v_i", key: "hubble_vi", unit: "km/s" },
      { tex: "d_i", key: "hubble_di", unit: "Mpc" },
    ],
  },
  time: {
    tex: String.raw`t_H = \frac{1}{H_0}, \qquad H_0 = 67.8\ \text{km/s/Mpc}`,
    symbols: [
      { tex: "t_H", key: "hubble_tH", unit: "10⁹ a" },
      { tex: "H_0", key: "hubble_H0", unit: "km/s/Mpc" },
    ],
  },
  age: {
    tex: String.raw`t_0 = \frac{2}{3\,H_0\sqrt{1 - \Omega_m}}\;\operatorname{arsinh}\sqrt{\frac{1 - \Omega_m}{\Omega_m}}`,
    symbols: [
      { tex: "t_0", key: "hubble_t0", unit: "10⁹ a" },
      { tex: "H_0", key: "hubble_H0", unit: "km/s/Mpc" },
      { tex: String.raw`\Omega_m`, key: "hubble_Om" },
    ],
  },
  other: {
    tex: String.raw`v = \left|H_0\,\vec r_C - H_0\,\vec r_B\right|`,
    symbols: [
      { tex: "v", key: "hubble_vC", unit: "km/s" },
      { tex: "H_0", key: "hubble_H0", unit: "km/s/Mpc" },
      { tex: String.raw`\vec r_B,\ \vec r_C`, key: "hubble_rBC", unit: "Mpc" },
    ],
  },
  half: {
    tex: String.raw`t = \int_{1/2}^{1} \frac{\mathrm{d}a}{a\,H_0\sqrt{\Omega_m/a^3 + 1 - \Omega_m}} \approx 7.95 \cdot 10^9\ \text{a}: \qquad a(-t) = \tfrac{1}{2}`,
    symbols: [
      { tex: "a", key: "hubble_a" },
      { tex: "t", key: "hubble_t", unit: "10⁹ a" },
      { tex: "H_0", key: "hubble_H0", unit: "km/s/Mpc" },
      { tex: String.raw`\Omega_m`, key: "hubble_Om" },
    ],
  },
});
