import { exhibitChecks } from "../check-types";
import cases from "./whitering.json";

export const CHECKS = exhibitChecks(cases, {
  speeds: {
    tex: String.raw`\frac{x_\mathrm{N}}{x_\mathrm{H}} = \sqrt{\frac{36.46}{17.03}}`,
    symbols: [{ tex: String.raw`x_\mathrm{N},\ x_\mathrm{H}`, key: "whitering_dNH", unit: "cm" }],
  },
  flight: {
    tex: String.raw`\bar v = \sqrt{\frac{8 \cdot 8.314 \cdot 296}{\pi \cdot 0.01703}}`,
    symbols: [{ tex: String.raw`\bar v`, key: "whitering_v", unit: "m/s" }],
  },
  alike: { tex: "s = 1 - 0.45875", symbols: [{ tex: "s", key: "whitering_s" }] },
  weak: { tex: "s = 1 - 0.5725", symbols: [{ tex: "s", key: "whitering_s" }] },
  last: {
    tex: String.raw`s = \frac{D_\mathrm{N}\,p_\mathrm{N}}{D_\mathrm{N}\,p_\mathrm{N} + D_\mathrm{H}\,p_\mathrm{H}}`,
    symbols: [
      { tex: "s", key: "whitering_s" },
      { tex: String.raw`D_\mathrm{N},\ D_\mathrm{H}`, key: "whitering_DNH", unit: "cm²/s" },
      { tex: String.raw`p_\mathrm{N},\ p_\mathrm{H}`, key: "whitering_pNH", unit: "hPa" },
    ],
  },
  root: {
    tex: String.raw`\frac{x_\mathrm{N}}{x_\mathrm{H}} = \sqrt{\frac{D_\mathrm{N}}{D_\mathrm{H}}}`,
    symbols: [
      { tex: String.raw`x_\mathrm{N},\ x_\mathrm{H}`, key: "whitering_dNH", unit: "cm" },
      { tex: String.raw`D_\mathrm{N},\ D_\mathrm{H}`, key: "whitering_DNH", unit: "cm²/s" },
    ],
  },
});
