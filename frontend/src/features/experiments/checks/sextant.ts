import { exhibitChecks } from "../check-types";
import cases from "./sextant.json";

const HEIGHT = { tex: "h", key: "sextant_h", unit: "°" };
const LATITUDE = { tex: String.raw`\varphi`, key: "sextant_phi", unit: "°" };
const DECLINATION = { tex: String.raw`\delta`, key: "sextant_delta", unit: "°" };
const MILES = [
  { tex: "x", key: "sextant_x", unit: "nmi" },
  { tex: "s", key: "sextant_s", unit: "s" },
];

export const CHECKS = exhibitChecks(cases, {
  mirrors: {
    tex: String.raw`h = 2\,\alpha`,
    symbols: [HEIGHT, { tex: String.raw`\alpha`, key: "sextant_alpha", unit: "°" }],
  },
  noon: { tex: String.raw`\varphi = \delta + (90^\circ - h)`, symbols: [LATITUDE, DECLINATION, HEIGHT] },
  dip: {
    tex: String.raw`k = 1.75'\,\sqrt{H}`,
    symbols: [
      { tex: "k", key: "sextant_k", unit: "′" },
      { tex: "H", key: "sextant_H", unit: "m" },
    ],
  },
  equinox: { tex: String.raw`h = 90^\circ - (\varphi - \delta)`, symbols: [HEIGHT, LATITUDE, DECLINATION] },
  seconds: { tex: String.raw`x = \frac{s}{4}`, symbols: MILES },
  sixty: { tex: String.raw`x = \frac{s}{4}\,\cos\varphi`, symbols: [...MILES, LATITUDE] },
});
