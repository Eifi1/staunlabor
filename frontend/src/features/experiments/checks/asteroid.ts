import { exhibitChecks } from "../check-types";
import cases from "./asteroid.json";

export const CHECKS = exhibitChecks(cases, {
  push: {
    tex: String.raw`\Delta v = \frac{\beta\,m\,U}{M}`,
    symbols: [
      { tex: String.raw`\Delta v`, key: "asteroid_dv", unit: "mm/s" },
      { tex: String.raw`\beta`, key: "asteroid_beta" },
      { tex: "m", key: "asteroid_m", unit: "kg" },
      { tex: "U", key: "asteroid_U", unit: "m/s" },
      { tex: "M", key: "asteroid_M", unit: "kg" },
    ],
  },
  lap: {
    tex: String.raw`\Delta P = \frac{3\,\Delta v}{v}\,P`,
    symbols: [
      { tex: String.raw`\Delta P`, key: "asteroid_dP", unit: "min" },
      { tex: String.raw`\Delta v`, key: "asteroid_dv", unit: "mm/s" },
      { tex: "v", key: "asteroid_vpair", unit: "mm/s" },
      { tex: "P", key: "asteroid_P", unit: "min" },
    ],
  },
  aim: {
    tex: String.raw`b_\text{min} = R\,\sqrt{1 + \frac{v_\text{e}^{\,2}}{v_\infty^{\,2}}}`,
    symbols: [
      { tex: String.raw`b_\text{min}`, key: "asteroid_bmin", unit: "km" },
      { tex: "R", key: "asteroid_R", unit: "km" },
      { tex: String.raw`v_\text{e}`, key: "asteroid_ve", unit: "km/s" },
      { tex: String.raw`v_\infty`, key: "asteroid_vinf", unit: "km/s" },
    ],
  },
  minutes: {
    tex: String.raw`T = \frac{2\,R}{v}`,
    symbols: [
      { tex: "T", key: "asteroid_T", unit: "s" },
      { tex: "R", key: "asteroid_R", unit: "km" },
      { tex: "v", key: "asteroid_v", unit: "km/s" },
    ],
  },
  kepler: {
    tex: String.raw`\begin{gathered} w = \frac{1}{2 - (1 + \Delta v/v)^2} \\[0.4em] \Delta s = v\,t\,(w^{3/2} - 1) \end{gathered}`,
    symbols: [
      { tex: "w", key: "asteroid_w" },
      { tex: String.raw`\Delta v`, key: "asteroid_dv", unit: "km/s" },
      { tex: "v", key: "asteroid_v", unit: "km/s" },
      { tex: String.raw`\Delta s`, key: "asteroid_ds", unit: "km" },
      { tex: "t", key: "asteroid_t", unit: "s" },
    ],
  },
  enough: {
    tex: String.raw`\Delta v = \frac{b_\text{min}}{3\,t\,\cos(\varphi/2)}`,
    symbols: [
      { tex: String.raw`\Delta v`, key: "asteroid_dv", unit: "km/s" },
      { tex: String.raw`b_\text{min}`, key: "asteroid_bmin", unit: "km" },
      { tex: "t", key: "asteroid_t", unit: "s" },
      { tex: String.raw`\varphi`, key: "asteroid_phi", unit: "°" },
    ],
  },
});
