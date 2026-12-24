import { exhibitChecks } from "../check-types";
import cases from "./quartz.json";

export const CHECKS = exhibitChecks(cases, {
  chain: {
    tex: String.raw`f_n = \frac{f}{2^n}`,
    symbols: [
      { tex: "f_n", key: "quartz_fn", unit: "Hz" },
      { tex: "f", key: "quartz_f", unit: "Hz" },
      { tex: "n", key: "quartz_n" },
    ],
  },
  real_fork: {
    tex: String.raw`f = \frac{1.875104^2}{2\pi}\,\frac{a}{l^2}\,\sqrt{\frac{E}{12\,\rho}}`,
    symbols: [
      { tex: "f", key: "quartz_f", unit: "Hz" },
      { tex: "a", key: "quartz_a", unit: "m" },
      { tex: "l", key: "quartz_l", unit: "m" },
      { tex: "E", key: "quartz_E", unit: "Pa" },
      { tex: String.raw`\rho`, key: "quartz_rho", unit: "kg/m³" },
    ],
  },
  example: {
    tex: String.raw`\frac{\Delta f}{f_0} = \beta\,(T - T_0)^2`,
    symbols: [
      { tex: String.raw`\Delta f/f_0`, key: "quartz_rel" },
      { tex: String.raw`\beta`, key: "quartz_beta", unit: "1/K²" },
      { tex: "T", key: "quartz_T", unit: "°C" },
      { tex: "T_0", key: "quartz_T0", unit: "°C" },
    ],
  },
  year: {
    tex: String.raw`G = \beta\,(T - T_0)^2\,D`,
    symbols: [
      { tex: "G", key: "quartz_G", unit: "s" },
      { tex: String.raw`\beta`, key: "quartz_beta", unit: "1/K²" },
      { tex: "T", key: "quartz_T", unit: "°C" },
      { tex: "T_0", key: "quartz_T0", unit: "°C" },
      { tex: "D", key: "quartz_D", unit: "s" },
    ],
  },
  cold_month: {
    tex: String.raw`G = \beta\,(T - T_0)^2\,D`,
    symbols: [
      { tex: "G", key: "quartz_G", unit: "s" },
      { tex: String.raw`\beta`, key: "quartz_beta", unit: "1/K²" },
      { tex: "T", key: "quartz_T", unit: "°C" },
      { tex: "T_0", key: "quartz_T0", unit: "°C" },
      { tex: "D", key: "quartz_D", unit: "s" },
    ],
  },
  micron: {
    tex: String.raw`G = \left(\frac{l_0^2}{l^2} - 1\right) D`,
    symbols: [
      { tex: "G", key: "quartz_G", unit: "s" },
      { tex: "l_0", key: "quartz_l0", unit: "m" },
      { tex: "l", key: "quartz_l", unit: "m" },
      { tex: "D", key: "quartz_D", unit: "s" },
    ],
  },
});
