import { exhibitChecks } from "../check-types";
import cases from "./eggcatch.json";

export const CHECKS = exhibitChecks(cases, {
  drop: {
    tex: String.raw`h = \frac{F_\mathrm{B}^2}{2\,k\,m\,g}`,
    symbols: [
      { tex: "h", key: "eggcatch_h", unit: "m" },
      { tex: String.raw`F_\mathrm{B}`, key: "eggcatch_FB", unit: "N" },
      { tex: "k", key: "eggcatch_k", unit: "N/m" },
      { tex: "m", key: "eggcatch_m", unit: "kg" },
      { tex: "g", key: "eggcatch_g", unit: "m/s²" },
    ],
  },
  shell: {
    tex: String.raw`E = \frac{F_\mathrm{B}\,\Delta}{2}`,
    symbols: [
      { tex: "E", key: "eggcatch_E", unit: "J" },
      { tex: String.raw`F_\mathrm{B}`, key: "eggcatch_FB", unit: "N" },
      { tex: String.raw`\Delta`, key: "eggcatch_D", unit: "m" },
    ],
  },
  shock: {
    tex: String.raw`\frac{a}{g} = \frac{h}{s}`,
    symbols: [
      { tex: "a", key: "eggcatch_a", unit: "m/s²" },
      { tex: "g", key: "eggcatch_g", unit: "m/s²" },
      { tex: "h", key: "eggcatch_h", unit: "m" },
      { tex: "s", key: "eggcatch_s", unit: "m" },
    ],
  },
  impulse: {
    tex: String.raw`t = \frac{m\,v}{F} = \frac{2\,s}{v}`,
    symbols: [
      { tex: "t", key: "eggcatch_t", unit: "s" },
      { tex: "m", key: "eggcatch_m", unit: "kg" },
      { tex: "v", key: "eggcatch_v", unit: "m/s" },
      { tex: "F", key: "eggcatch_F", unit: "N" },
      { tex: "s", key: "eggcatch_s", unit: "m" },
    ],
  },
  sheet: {
    tex: String.raw`F = \frac{m\,v^2}{s}`,
    symbols: [
      { tex: "F", key: "eggcatch_F", unit: "N" },
      { tex: "m", key: "eggcatch_m", unit: "kg" },
      { tex: "v", key: "eggcatch_v", unit: "m/s" },
      { tex: "s", key: "eggcatch_s", unit: "m" },
    ],
  },
  record: {
    tex: String.raw`s = \frac{\tfrac12\,m\,g\,d - E}{F_\mathrm{B}}`,
    symbols: [
      { tex: "s", key: "eggcatch_s", unit: "m" },
      { tex: "m", key: "eggcatch_m", unit: "kg" },
      { tex: "g", key: "eggcatch_g", unit: "m/s²" },
      { tex: "d", key: "eggcatch_d", unit: "m" },
      { tex: "E", key: "eggcatch_E", unit: "J" },
      { tex: String.raw`F_\mathrm{B}`, key: "eggcatch_FB", unit: "N" },
    ],
  },
});
