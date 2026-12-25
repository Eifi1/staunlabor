import { exhibitChecks } from "../check-types";
import cases from "./tension.json";

export const CHECKS = exhibitChecks(cases, {
  iapws: {
    tex: String.raw`\sigma = B\,\tau^{\mu}\,(1 + b\,\tau), \quad \tau = 1 - \frac{T}{T_c}, \qquad B = 235.8\ \text{mN/m}, \quad b = -0.625, \quad \mu = 1.256, \quad T_c = 647.096\ \text{K}, \quad T = 293.15\ \text{K}`,
    symbols: [
      { tex: String.raw`\sigma`, key: "tension_sigma", unit: "mN/m" },
      { tex: String.raw`\tau`, key: "tension_tau" },
      { tex: "T", key: "tension_T", unit: "K" },
      { tex: "T_c", key: "tension_Tc", unit: "K" },
    ],
  },
  thin_ring: {
    tex: String.raw`F = 2\pi\,(r_i + r_a)\,\gamma, \quad r_i = R - r, \quad r_a = R + r, \qquad R = \frac{6.014\ \text{cm}}{2\pi}, \quad r = \frac{R}{53.5}, \quad \gamma = 72.736\ \text{mN/m}`,
    symbols: [
      { tex: "F", key: "tension_F", unit: "mN" },
      { tex: "r_i, r_a", key: "tension_ria", unit: "m" },
      { tex: "R", key: "tension_R", unit: "m" },
      { tex: "r", key: "tension_r", unit: "m" },
      { tex: String.raw`\gamma`, key: "tension_gamma", unit: "mN/m" },
    ],
  },
  buoyancy: {
    tex: String.raw`F = -\rho\,g \cdot 2\pi R \cdot \pi r^2, \qquad \rho = 998.2071\ \text{kg/m}^3, \quad g = 9.80665\ \text{m/s}^2`,
    symbols: [
      { tex: "F", key: "tension_F", unit: "mN" },
      { tex: String.raw`\rho`, key: "tension_rho", unit: "kg/m³" },
      { tex: "g", key: "tension_g", unit: "m/s²" },
      { tex: "R", key: "tension_R", unit: "m" },
      { tex: "r", key: "tension_r", unit: "m" },
    ],
  },
  zuidema_water: {
    tex: String.raw`(f - a)^2 = \frac{4b}{\pi^2}\,\frac{1}{R^2}\,\frac{P}{D - d} + C, \quad C = 0.04534 - 1.679\,\frac{r}{R}, \quad a = 0.7250, \quad b = 0.0009075\ \text{s}^2/\text{cm}, \quad P = \frac{F_{\max}}{4\pi R}`,
    symbols: [
      { tex: "f", key: "tension_f" },
      { tex: "P", key: "tension_P", unit: "dyn/cm" },
      { tex: "R, r", key: "tension_Rr", unit: "cm" },
      { tex: "D - d", key: "tension_D", unit: "g/cm³" },
      { tex: String.raw`F_{\max}`, key: "tension_Fmax", unit: "mN" },
    ],
  },
  zuidema_soap: {
    tex: String.raw`(f - a)^2 = \frac{4b}{\pi^2}\,\frac{1}{R^2}\,\frac{P}{D - d} + C, \quad C = 0.04534 - 1.679\,\frac{r}{R}, \quad P = \frac{F_{\max}}{4\pi R}, \quad \gamma = 30.0\ \text{dyn/cm}`,
    symbols: [
      { tex: "f", key: "tension_f" },
      { tex: "P", key: "tension_P", unit: "dyn/cm" },
      { tex: "R, r", key: "tension_Rr", unit: "cm" },
      { tex: "D - d", key: "tension_D", unit: "g/cm³" },
      { tex: String.raw`F_{\max}`, key: "tension_Fmax", unit: "mN" },
      { tex: String.raw`\gamma`, key: "tension_gamma", unit: "mN/m" },
    ],
  },
  wide_ring: {
    tex: String.raw`\cos\theta = 1 - \frac{z^2}{2a^2} \ \overset{\theta = 90^\circ}{\Longrightarrow}\ z = \sqrt{2}\,a, \qquad a = \sqrt{\frac{\gamma}{\rho\,g}}`,
    symbols: [
      { tex: "z", key: "tension_z", unit: "mm" },
      { tex: String.raw`\theta`, key: "tension_theta", unit: "°" },
      { tex: "a", key: "tension_a", unit: "mm" },
      { tex: String.raw`\gamma`, key: "tension_gamma", unit: "mN/m" },
      { tex: String.raw`\rho`, key: "tension_rho", unit: "kg/m³" },
      { tex: "g", key: "tension_g", unit: "m/s²" },
    ],
  },
});
