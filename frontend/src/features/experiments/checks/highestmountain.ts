import { exhibitChecks } from "../check-types";
import cases from "./highestmountain.json";

const h = { tex: String.raw`h_{\max}`, key: "highestmountain_limit", unit: "m" };
const Y = { tex: "Y", key: "highestmountain_Y", unit: "Pa" };
const rho = { tex: String.raw`\varrho`, key: "highestmountain_rho", unit: "kg/m³" };
const g = { tex: "g", key: "highestmountain_g", unit: "m/s²" };

const LIMIT = { tex: String.raw`h_{\max} = \frac{2\,Y}{\varrho\,g}`, symbols: [h, Y, rho, g] };

export const CHECKS = exhibitChecks(cases, {
  granite: LIMIT,
  moon: LIMIT,
  olympus: LIMIT,
  round: {
    tex: String.raw`R = \sqrt{\frac{15\,Y}{\pi\,G\,\varrho^2}}`,
    symbols: [
      { tex: "R", key: "highestmountain_R", unit: "m" },
      Y,
      { tex: "G", key: "highestmountain_G", unit: "m³/(kg·s²)" },
      rho,
    ],
  },
  thirty: {
    tex: String.raw`\sigma = \tfrac12\,\varrho\,g\,h`,
    symbols: [
      { tex: String.raw`\sigma`, key: "highestmountain_sigma", unit: "Pa" },
      rho,
      g,
      { tex: "h", key: "highestmountain_h", unit: "m" },
    ],
  },
  mars: {
    tex: String.raw`n = \frac{g_\mathrm{E}}{g}`,
    symbols: [
      { tex: "n", key: "highestmountain_n" },
      { tex: String.raw`g_\mathrm{E}`, key: "highestmountain_gE", unit: "m/s²" },
      g,
    ],
  },
});
