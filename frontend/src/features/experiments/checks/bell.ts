import { exhibitChecks } from "../check-types";
import cases from "./bell.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  taylor: {
    tex: String.raw`R_T = \frac{\rho\,Q\,u}{4\pi\sigma}, \qquad L = \frac{D_0\,\mathrm{We}}{16}, \quad \mathrm{We} = \frac{\rho\,U_0^2\,D_0}{\sigma}`,
    symbols: [
      { tex: "R_T", key: "bell_RT", unit: "m" },
      { tex: String.raw`\rho`, key: "bell_rho", unit: "kg/m³" },
      { tex: "Q", key: "bell_Q", unit: "m³/s" },
      { tex: "u", key: "bell_u", unit: "m/s" },
      { tex: String.raw`\sigma`, key: "bell_sigma", unit: "N/m" },
      { tex: "L", key: "bell_L", unit: "m" },
      { tex: "D_0", key: "bell_D0", unit: "m" },
      { tex: String.raw`\mathrm{We}`, key: "bell_We" },
      { tex: "U_0", key: "bell_U0", unit: "m/s" },
    ],
  },
  exit_bend: {
    tex: String.raw`\frac{2\sigma}{r_c} + \frac{2\sigma\cos\varphi}{r} - \Delta P + \rho g t\sin\varphi - \frac{\rho t u^2}{r_c} = 0, \qquad Q = 2\pi r t u`,
    symbols: [
      { tex: "r_c", key: "bell_rc", unit: "m" },
      { tex: String.raw`\sigma`, key: "bell_sigma", unit: "N/m" },
      { tex: String.raw`\varphi`, key: "bell_phi", unit: "°" },
      { tex: "r", key: "bell_r", unit: "m" },
      { tex: String.raw`\Delta P`, key: "bell_dP", unit: "Pa" },
      { tex: String.raw`\rho`, key: "bell_rho", unit: "kg/m³" },
      G,
      { tex: "t", key: "bell_t", unit: "m" },
      { tex: "u", key: "bell_u", unit: "m/s" },
      { tex: "Q", key: "bell_Q", unit: "m³/s" },
    ],
  },
  thickness: {
    tex: String.raw`h = \frac{Q}{2\pi r u}, \qquad u^2 = U_0^2 - 2 g z`,
    symbols: [
      { tex: "h", key: "bell_t", unit: "m" },
      { tex: "Q", key: "bell_Q", unit: "m³/s" },
      { tex: "r", key: "bell_r", unit: "m" },
      { tex: "u", key: "bell_u", unit: "m/s" },
      { tex: "U_0", key: "bell_U0", unit: "m/s" },
      G,
      { tex: "z", key: "bell_z", unit: "m" },
    ],
  },
  catenary_width: {
    tex: String.raw`L - r = a\cosh\frac{z - z_e}{a}, \quad a = (L - R)\sin\theta_0, \qquad r_{max} = L - a`,
    symbols: [
      { tex: "L", key: "bell_L", unit: "m" },
      { tex: "r", key: "bell_r", unit: "m" },
      { tex: "a", key: "bell_a", unit: "m" },
      { tex: "z", key: "bell_z", unit: "m" },
      { tex: "z_e", key: "bell_ze", unit: "m" },
      { tex: "R", key: "bell_R", unit: "m" },
      { tex: String.raw`\theta_0`, key: "bell_theta0", unit: "°" },
    ],
  },
  catenary_depth: {
    tex: String.raw`H = a\left(\operatorname{arcosh}\frac{L - R}{a} + \operatorname{arcosh}\frac{L - r_p}{a}\right)`,
    symbols: [
      { tex: "H", key: "bell_H", unit: "m" },
      { tex: "a", key: "bell_a", unit: "m" },
      { tex: "L", key: "bell_L", unit: "m" },
      { tex: "R", key: "bell_R", unit: "m" },
      { tex: "r_p", key: "bell_rp", unit: "m" },
    ],
  },
});
