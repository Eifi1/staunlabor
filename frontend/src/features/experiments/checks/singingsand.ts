import { exhibitChecks } from "../check-types";
import cases from "./singingsand.json";

const BEAT = {
  tex: String.raw`f = 0.4\,\sqrt{\frac{g}{d}}`,
  symbols: [
    { tex: "f", key: "singingsand_f", unit: "Hz" },
    { tex: "g", key: "singingsand_g", unit: "m/s²" },
    { tex: "d", key: "singingsand_d", unit: "m" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  tarfaya: BEAT,
  copiapo: BEAT,
  nevada: BEAT,
  least: {
    tex: String.raw`h_\mathrm{min} = \frac{U_\mathrm{min}}{f}`,
    symbols: [
      { tex: String.raw`h_\mathrm{min}`, key: "singingsand_hmin", unit: "m" },
      { tex: String.raw`U_\mathrm{min}`, key: "singingsand_Umin", unit: "m/s" },
      { tex: "f", key: "singingsand_f", unit: "Hz" },
    ],
  },
  mixed: {
    tex: String.raw`n = 12\,\log_2 \sqrt{\frac{d_\mathrm{max}}{d_\mathrm{min}}}`,
    symbols: [
      { tex: "n", key: "singingsand_n" },
      { tex: String.raw`d_\mathrm{max}`, key: "singingsand_dmax", unit: "m" },
      { tex: String.raw`d_\mathrm{min}`, key: "singingsand_dmin", unit: "m" },
    ],
  },
  layer: {
    tex: String.raw`f_\mathrm{S} = \frac{c_1}{2\,H\,\sqrt{1 - \left(\frac{c_1}{c_2}\right)^2}}`,
    symbols: [
      { tex: String.raw`f_\mathrm{S}`, key: "singingsand_fS", unit: "Hz" },
      { tex: "c_1", key: "singingsand_c1", unit: "m/s" },
      { tex: "c_2", key: "singingsand_c2", unit: "m/s" },
      { tex: "H", key: "singingsand_H", unit: "m" },
    ],
  },
});
