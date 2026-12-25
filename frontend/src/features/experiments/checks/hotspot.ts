import { exhibitChecks } from "../check-types";
import cases from "./hotspot.json";

export const CHECKS = exhibitChecks(cases, {
  image: {
    tex: String.raw`\frac{1}{g} + \frac{1}{b} = \frac{1}{f} \qquad\Rightarrow\qquad b = \frac{1}{1/f - 1/g}`,
    symbols: [
      { tex: "g", key: "hotspot_g", unit: "m" },
      { tex: "b", key: "hotspot_b", unit: "m" },
      { tex: "f", key: "hotspot_f", unit: "m" },
    ],
  },
  spot: {
    tex: String.raw`m = -\frac{b}{g}, \qquad s' = \lvert m\rvert\,s = s\,\frac{b}{g}`,
    symbols: [
      { tex: "m", key: "hotspot_m" },
      { tex: "b", key: "hotspot_b", unit: "m" },
      { tex: "g", key: "hotspot_g", unit: "m" },
      { tex: "s", key: "hotspot_s", unit: "m" },
      { tex: "s'", key: "hotspot_sp", unit: "m" },
    ],
  },
  image_light: {
    tex: String.raw`E = R\,L\,\pi\sin^2\theta, \quad L = \frac{I}{\pi s^2/4}, \quad I = \frac{2\,\eta\,P}{4\pi}, \quad \sin^2\theta = \frac{a^2}{a^2 + b^2}`,
    symbols: [
      { tex: "E", key: "hotspot_E", unit: "W/m²" },
      { tex: "R", key: "hotspot_R" },
      { tex: "L", key: "hotspot_L", unit: "W/(m²·sr)" },
      { tex: String.raw`\theta`, key: "hotspot_theta", unit: "rad" },
      { tex: "I", key: "hotspot_I", unit: "W/sr" },
      { tex: "s", key: "hotspot_s", unit: "m" },
      { tex: String.raw`\eta`, key: "hotspot_eta" },
      { tex: "P", key: "hotspot_P", unit: "W" },
      { tex: "a", key: "hotspot_a", unit: "m" },
      { tex: "b", key: "hotspot_b", unit: "m" },
    ],
  },
  focus: {
    tex: String.raw`\rho = \frac{s\,b}{2g}\cdot\frac{f}{b - f}, \qquad E = R\,L\,\pi\,\frac{\rho^2}{\rho^2 + f^2}`,
    symbols: [
      { tex: String.raw`\rho`, key: "hotspot_rho", unit: "m" },
      { tex: "s", key: "hotspot_s", unit: "m" },
      { tex: "b", key: "hotspot_b", unit: "m" },
      { tex: "g", key: "hotspot_g", unit: "m" },
      { tex: "f", key: "hotspot_f", unit: "m" },
      { tex: "E", key: "hotspot_E", unit: "W/m²" },
      { tex: "R", key: "hotspot_R" },
      { tex: "L", key: "hotspot_L", unit: "W/(m²·sr)" },
    ],
  },
  sun_limit: {
    tex: String.raw`L_\odot = \frac{E_\odot}{\Omega}, \quad \Omega = 2\pi\,(1 - \cos\alpha), \quad \sin\alpha = \frac{R_\odot}{\text{au}}, \qquad E_{\max} = R\,\pi\,L_\odot`,
    symbols: [
      { tex: String.raw`L_\odot`, key: "hotspot_Lsun", unit: "W/(m²·sr)" },
      { tex: String.raw`E_\odot`, key: "hotspot_Esun", unit: "W/m²" },
      { tex: String.raw`\Omega`, key: "hotspot_Omega", unit: "sr" },
      { tex: String.raw`\alpha`, key: "hotspot_alpha", unit: "rad" },
      { tex: String.raw`R_\odot`, key: "hotspot_Rsun", unit: "m" },
      { tex: String.raw`\text{au}`, key: "hotspot_au", unit: "m" },
      { tex: String.raw`E_{\max}`, key: "hotspot_Emax", unit: "W/m²" },
      { tex: "R", key: "hotspot_R" },
    ],
  },
  card: {
    tex: String.raw`2\sigma\left(T^4 - T_0^4\right) = E`,
    symbols: [
      { tex: String.raw`\sigma`, key: "hotspot_sigma", unit: "W/(m²·K⁴)" },
      { tex: "T", key: "hotspot_T", unit: "K" },
      { tex: "T_0", key: "hotspot_T0", unit: "K" },
      { tex: "E", key: "hotspot_E", unit: "W/m²" },
    ],
  },
});
