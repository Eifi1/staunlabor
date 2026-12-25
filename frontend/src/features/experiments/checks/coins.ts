import { exhibitChecks } from "../check-types";
import cases from "./coins.json";

export const CHECKS = exhibitChecks(cases, {
  lift: {
    tex: String.raw`F_L = \frac{3\mu_0\,m^2}{32\pi\,h^4}\left[1 - \frac{w}{\sqrt{v^2 + w^2}}\right], \qquad w = \frac{2}{\mu_0\,\sigma\,d}`,
    symbols: [
      { tex: "F_L", key: "coins_FL", unit: "N" },
      { tex: String.raw`\mu_0`, key: "coins_mu0", unit: "N/A²" },
      { tex: "m", key: "coins_m", unit: "A·m²" },
      { tex: "h", key: "coins_h", unit: "m" },
      { tex: "v", key: "coins_v", unit: "m/s" },
      { tex: "w", key: "coins_w", unit: "m/s" },
      { tex: String.raw`\sigma`, key: "coins_sigma", unit: "S/m" },
      { tex: "d", key: "coins_d", unit: "m" },
    ],
  },
  speed: {
    tex: String.raw`M\,\frac{du}{ds} = \frac{F_D(v - u)}{v - u}, \qquad F_D = \frac{w}{v}\,F_L, \qquad 0 \le s \le 2a`,
    symbols: [
      { tex: "M", key: "coins_M", unit: "kg" },
      { tex: "u", key: "coins_u", unit: "m/s" },
      { tex: "s", key: "coins_s", unit: "m" },
      { tex: "F_D", key: "coins_FD", unit: "N" },
      { tex: "F_L", key: "coins_FL", unit: "N" },
      { tex: "v", key: "coins_v", unit: "m/s" },
      { tex: "w", key: "coins_w", unit: "m/s" },
      { tex: "a", key: "coins_a", unit: "m" },
    ],
  },
  slow: {
    tex: String.raw`F_D \approx F_I\,\frac{v}{2w}, \qquad u = \frac{F_D}{M}\cdot\frac{2a}{v} = \frac{F_I\,a}{M\,w}`,
    symbols: [
      { tex: "F_D", key: "coins_FD", unit: "N" },
      { tex: "F_I", key: "coins_FI", unit: "N" },
      { tex: "v", key: "coins_v", unit: "m/s" },
      { tex: "w", key: "coins_w", unit: "m/s" },
      { tex: "u", key: "coins_u", unit: "m/s" },
      { tex: "M", key: "coins_M", unit: "kg" },
      { tex: "a", key: "coins_a", unit: "m" },
    ],
  },
  aluminium: {
    tex: String.raw`\frac{u_\text{Al}}{u_\text{Cu}} = \frac{(\sigma/\rho)_\text{Al}}{(\sigma/\rho)_\text{Cu}} = \frac{\rho_{e,\text{Cu}}\,\rho_\text{Cu}}{\rho_{e,\text{Al}}\,\rho_\text{Al}}`,
    symbols: [
      { tex: "u", key: "coins_u", unit: "m/s" },
      { tex: String.raw`\sigma`, key: "coins_sigma", unit: "S/m" },
      { tex: String.raw`\rho`, key: "coins_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_e`, key: "coins_rho_e", unit: "Ω·m" },
    ],
  },
  cupronickel: {
    tex: String.raw`\frac{u_\text{Cu}}{u_\text{CuNi}} = \frac{\rho_{e,\text{CuNi}}\,\rho_\text{CuNi}}{\rho_{e,\text{Cu}}\,\rho_\text{Cu}}`,
    symbols: [
      { tex: "u", key: "coins_u", unit: "m/s" },
      { tex: String.raw`\rho`, key: "coins_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_e`, key: "coins_rho_e", unit: "Ω·m" },
    ],
  },
});
