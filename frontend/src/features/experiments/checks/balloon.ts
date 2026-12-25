import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./balloon.json";

const LIFT: CheckSymbol = { tex: "m", key: "balloon_m", unit: "kg" };
const VOLUME: CheckSymbol = { tex: "V", key: "balloon_V", unit: "m³" };
const DENSITIES: CheckSymbol = {
  tex: String.raw`\varrho_\mathrm{o},\ \varrho_\mathrm{i}`,
  key: "balloon_rho_oi",
  unit: "kg/m³",
};

export const CHECKS = exhibitChecks(cases, {
  ninety_nine: {
    tex: String.raw`\begin{aligned} m &= V(\varrho_\mathrm{o} - \varrho_\mathrm{i}) \\ &= 2831.7\ \text{m}^3 \\ & \cdot (1.2041 - 0.9486)\ \text{kg/m}^3 \end{aligned}`,
    symbols: [LIFT, VOLUME, DENSITIES],
  },
  hottest: {
    tex: String.raw`\begin{aligned} m &= V(\varrho_\mathrm{o} - \varrho_\mathrm{i}) \\ &= 2831.7\ \text{m}^3 \\ & \cdot (1.2041 - 0.8978)\ \text{kg/m}^3 \end{aligned}`,
    symbols: [LIFT, VOLUME, DENSITIES],
  },
  standard_air: {
    tex: String.raw`\varrho = \frac{p\,M}{R\,T}, \qquad T = 288.15\ \text{K}`,
    symbols: [
      { tex: String.raw`\varrho`, key: "balloon_rho", unit: "kg/m³" },
      { tex: "p", key: "balloon_p", unit: "Pa" },
      { tex: "M", key: "balloon_M", unit: "kg/kmol" },
      { tex: "R", key: "balloon_R", unit: "J/(kmol·K)" },
      { tex: "T", key: "balloon_T", unit: "K" },
    ],
  },
  helium: {
    tex: String.raw`\begin{aligned} \frac{m}{V} &= \varrho_\mathrm{o} - \varrho_\mathrm{He} \\ &= (1.292 - 0.178)\ \text{kg/m}^3 \end{aligned}`,
    symbols: [
      LIFT,
      VOLUME,
      { tex: String.raw`\varrho_\mathrm{o},\ \varrho_\mathrm{He}`, key: "balloon_rho_he", unit: "kg/m³" },
    ],
  },
  higher: {
    tex: String.raw`1 - \frac{m(1000\ \text{m})}{m(0)} \approx 3\ \%`,
    symbols: [{ tex: "m(h)", key: "balloon_mh", unit: "kg" }],
  },
  skin: {
    tex: String.raw`\begin{aligned} m &= \frac{1}{g}\oint \Delta p\,\cos\theta\,\mathrm{d}A, \\ \Delta p &= (\varrho_\mathrm{o} - \varrho_\mathrm{i})\,g\,r\,(1 + \cos\theta) \end{aligned}`,
    symbols: [
      LIFT,
      { tex: "g", key: "balloon_g", unit: "m/s²" },
      { tex: String.raw`\Delta p`, key: "balloon_dp", unit: "Pa" },
      { tex: String.raw`\theta`, key: "balloon_theta", unit: "rad" },
      { tex: "A", key: "balloon_A", unit: "m²" },
      DENSITIES,
      { tex: "r", key: "balloon_r", unit: "m" },
    ],
  },
});
