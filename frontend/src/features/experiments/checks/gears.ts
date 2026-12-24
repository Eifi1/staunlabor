import { exhibitChecks } from "../check-types";
import cases from "./gears.json";

export const CHECKS = exhibitChecks(cases, {
  speed: {
    tex: String.raw`\frac{\omega_2}{\omega_1} = \frac{z_1}{z_2} = \frac{21}{42} = 0.5`,
    symbols: [
      { tex: String.raw`\omega_1, \omega_2`, key: "gears_omega", unit: "rad/s" },
      { tex: "z_1, z_2", key: "gears_z" },
    ],
  },
  torque: {
    tex: String.raw`\frac{T_2}{T_1} = \frac{z_2}{z_1} = \frac{51}{17} = 3`,
    symbols: [
      { tex: "T_1, T_2", key: "gears_T", unit: "N·m" },
      { tex: "z_1, z_2", key: "gears_z" },
    ],
  },
  contact: {
    tex: String.raw`\begin{gathered} \varepsilon = \frac{l}{p_b}, \quad p_b = \pi m \cos\alpha, \\ l = \tfrac12\left[\sqrt{d_{a1}^2 - d_{b1}^2} + \sqrt{d_{a2}^2 - d_{b2}^2} - \sqrt{4a^2 - (d_{b1} + d_{b2})^2}\right] \end{gathered}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "gears_eps" },
      { tex: "l", key: "gears_l", unit: "mm" },
      { tex: "p_b", key: "gears_pb", unit: "mm" },
      { tex: "m", key: "gears_m", unit: "mm" },
      { tex: String.raw`\alpha`, key: "gears_alpha", unit: "°" },
      { tex: "d_{a1}, d_{a2}", key: "gears_da", unit: "mm" },
      { tex: "d_{b1}, d_{b2}", key: "gears_db", unit: "mm" },
      { tex: "a", key: "gears_a", unit: "mm" },
    ],
  },
  hunting: {
    tex: String.raw`n = \frac{z_2}{\gcd(z_1, z_2)} = \frac{37}{\gcd(18, 37)} = 37`,
    symbols: [
      { tex: "n", key: "gears_n" },
      { tex: "z_1, z_2", key: "gears_z" },
      { tex: String.raw`\gcd`, key: "gears_gcd" },
    ],
  },
  rubbing: {
    tex: String.raw`v = (\omega_1 + \omega_2)\,s = 0.6283\ \text{s}^{-1} \cdot 9.99\ \text{mm}`,
    symbols: [
      { tex: "v", key: "gears_v", unit: "mm/s" },
      { tex: String.raw`\omega_1, \omega_2`, key: "gears_omega", unit: "rad/s" },
      { tex: "s", key: "gears_s", unit: "mm" },
    ],
  },
  pegs: {
    tex: String.raw`|C_1 C_2| = D, \qquad q = \frac{z_2}{z_1}\cdot\frac{\Delta\psi}{\Delta\varphi}`,
    symbols: [
      { tex: "C_1, C_2", key: "gears_C" },
      { tex: "D", key: "gears_D", unit: "mm" },
      { tex: "q", key: "gears_q" },
      { tex: String.raw`\varphi, \psi`, key: "gears_angles", unit: "rad" },
      { tex: "z_1, z_2", key: "gears_z" },
    ],
  },
});
