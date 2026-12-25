import { exhibitChecks } from "../check-types";
import cases from "./roche.json";

export const CHECKS = exhibitChecks(cases, {
  still: {
    tex: String.raw`d = R\left(\frac{2\rho_M}{\rho_m}\right)^{1/3}`,
    symbols: [
      { tex: "d", key: "roche_d", unit: "km" },
      { tex: "R", key: "roche_R", unit: "km" },
      { tex: String.raw`\rho_M`, key: "roche_rhoM", unit: "kg/m³" },
      { tex: String.raw`\rho_m`, key: "roche_rhom", unit: "kg/m³" },
    ],
  },
  earth: {
    tex: String.raw`d = 2.455\,R\left(\frac{\rho_M}{\rho_m}\right)^{1/3}`,
    symbols: [
      { tex: "d", key: "roche_d", unit: "km" },
      { tex: "R", key: "roche_R", unit: "km" },
      { tex: String.raw`\rho_M`, key: "roche_rhoM", unit: "kg/m³" },
      { tex: String.raw`\rho_m`, key: "roche_rhom", unit: "kg/m³" },
    ],
  },
  torn: {
    tex: String.raw`\mu_{\max} = \frac{4}{3}\,\frac{\rho_M}{\rho_m}\left(\frac{R}{d}\right)^3`,
    symbols: [
      { tex: String.raw`\mu_{\max}`, key: "roche_mu" },
      { tex: String.raw`\rho_M`, key: "roche_rhoM", unit: "kg/m³" },
      { tex: String.raw`\rho_m`, key: "roche_rhom", unit: "kg/m³" },
      { tex: "R", key: "roche_R", unit: "km" },
      { tex: "d", key: "roche_d", unit: "km" },
    ],
  },
  stones: {
    tex: String.raw`3\left(\frac{r}{d}\right)^3 = \frac{m}{M} \;\Rightarrow\; d = R\left(\frac{3\rho_M}{\rho_m}\right)^{1/3}`,
    symbols: [
      { tex: "r", key: "roche_r", unit: "km" },
      { tex: "d", key: "roche_d", unit: "km" },
      { tex: "m, M", key: "roche_masses", unit: "kg" },
      { tex: "R", key: "roche_R", unit: "km" },
      { tex: String.raw`\rho_M`, key: "roche_rhoM", unit: "kg/m³" },
      { tex: String.raw`\rho_m`, key: "roche_rhom", unit: "kg/m³" },
    ],
  },
  pan: {
    tex: String.raw`T = 2\pi\sqrt{\frac{d^3}{G M}}`,
    symbols: [
      { tex: "T", key: "roche_T", unit: "s" },
      { tex: "d", key: "roche_away", unit: "m" },
      { tex: "G", key: "roche_G", unit: "m³/(kg·s²)" },
      { tex: "M", key: "roche_planet", unit: "kg" },
    ],
  },
  ring: {
    tex: String.raw`N = \frac{1}{q_- - q_+}, \qquad q_\pm = \left(\frac{2}{1 \pm \varepsilon} - (1 \pm \varepsilon)^2\right)^{3/2}`,
    symbols: [
      { tex: "N", key: "roche_N" },
      { tex: String.raw`q_-, q_+`, key: "roche_q" },
      { tex: String.raw`\varepsilon`, key: "roche_eps" },
    ],
  },
});
