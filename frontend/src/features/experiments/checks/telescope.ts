import { exhibitChecks } from "../check-types";
import cases from "./telescope.json";

export const CHECKS = exhibitChecks(cases, {
  forty: {
    tex: String.raw`M = -\frac{f_1}{f_2}`,
    symbols: [
      { tex: "M", key: "telescope_M" },
      { tex: "f_1", key: "telescope_f1", unit: "mm" },
      { tex: "f_2", key: "telescope_f2", unit: "mm" },
    ],
  },
  moon: {
    tex: String.raw`\beta = |M|\,\alpha`,
    symbols: [
      { tex: String.raw`\beta`, key: "telescope_beta", unit: "°" },
      { tex: "M", key: "telescope_M" },
      { tex: String.raw`\alpha`, key: "telescope_alpha", unit: "°" },
    ],
  },
  binoculars: {
    tex: String.raw`d = \frac{D}{|M|}`,
    symbols: [
      { tex: "d", key: "telescope_d", unit: "mm" },
      { tex: "D", key: "telescope_D", unit: "mm" },
      { tex: "M", key: "telescope_M" },
    ],
  },
  rayleigh: {
    tex: String.raw`\theta = 1.22\,\frac{\lambda}{D} \cdot 206\,265''`,
    symbols: [
      { tex: String.raw`\theta`, key: "telescope_theta", unit: "″" },
      { tex: String.raw`\lambda`, key: "telescope_lambda", unit: "m" },
      { tex: "D", key: "telescope_D", unit: "m" },
    ],
  },
  empty: {
    tex: String.raw`M_{\max} = 2\,D`,
    symbols: [
      { tex: String.raw`M_{\max}`, key: "telescope_Mmax" },
      { tex: "D", key: "telescope_D", unit: "mm" },
    ],
  },
  keyhole: {
    tex: String.raw`\varphi = \frac{p}{L}, \qquad L = f_1 - |f_2|`,
    symbols: [
      { tex: String.raw`\varphi`, key: "telescope_phi", unit: "rad" },
      { tex: "p", key: "telescope_p", unit: "mm" },
      { tex: "L", key: "telescope_L", unit: "mm" },
      { tex: "f_1", key: "telescope_f1", unit: "mm" },
      { tex: "f_2", key: "telescope_f2", unit: "mm" },
    ],
  },
});
