import { exhibitChecks } from "../check-types";
import cases from "./spidersilk.json";

const STRETCH = { tex: String.raw`\varepsilon`, key: "spidersilk_epsilon" };
const MASS = { tex: "m", key: "spidersilk_m", unit: "kg" };
const SPEED = { tex: "v", key: "spidersilk_v", unit: "m/s" };
const LOSS = { tex: "H", key: "spidersilk_H" };

export const CHECKS = exhibitChecks(cases, {
  strength: {
    tex: String.raw`\sigma(0.27) = 1200\ \text{MPa}`,
    symbols: [{ tex: String.raw`\sigma`, key: "spidersilk_sigma", unit: "MPa" }],
  },
  toughness: {
    tex: String.raw`w = \int_0^{0.27} \sigma\,\mathrm{d}\varepsilon`,
    symbols: [
      { tex: "w", key: "spidersilk_w", unit: "MJ/m³" },
      { tex: String.raw`\sigma`, key: "spidersilk_sigma", unit: "MPa" },
      STRETCH,
    ],
  },
  impact: {
    tex: String.raw`E = \tfrac{1}{2}\,m\,v^2`,
    symbols: [{ tex: "E", key: "spidersilk_E", unit: "J" }, MASS, SPEED],
  },
  reach: {
    tex: String.raw`\tfrac{1}{2}\,m\,v^2 = \int_0^{y} F\,\mathrm{d}y'`,
    symbols: [
      MASS,
      SPEED,
      { tex: "y", key: "spidersilk_y", unit: "m" },
      { tex: "y'", key: "spidersilk_y1", unit: "m" },
      { tex: "F", key: "spidersilk_F", unit: "N" },
    ],
  },
  back: {
    tex: String.raw`v' = v\,\sqrt{1 - H}`,
    symbols: [{ tex: "v'", key: "spidersilk_v1", unit: "m/s" }, SPEED, LOSS],
  },
  rubber: {
    tex: String.raw`k = \left\lceil \frac{\ln 0.01}{\ln(1 - H)} \right\rceil`,
    symbols: [{ tex: "k", key: "spidersilk_k" }, LOSS],
  },
});
