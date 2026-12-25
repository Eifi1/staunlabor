import { exhibitChecks } from "../check-types";
import cases from "./oloid.json";

export const CHECKS = exhibitChecks(cases, {
  area: {
    tex: String.raw`A = 4\pi r^2`,
    symbols: [
      { tex: "A", key: "oloid_A", unit: "m²" },
      { tex: "r", key: "oloid_r", unit: "m" },
    ],
  },
  volume: {
    tex: String.raw`V = \tfrac23\Bigl(2E\bigl(\tfrac34\bigr) + K\bigl(\tfrac34\bigr)\Bigr)\,r^3 \approx 3.0524184684\,r^3`,
    symbols: [
      { tex: "V", key: "oloid_V", unit: "m³" },
      { tex: "K, E", key: "oloid_KE" },
      { tex: "r", key: "oloid_r", unit: "m" },
    ],
  },
  line: {
    tex: String.raw`\ell = \sqrt3\,r`,
    symbols: [
      { tex: String.raw`\ell`, key: "oloid_l", unit: "m" },
      { tex: "r", key: "oloid_r", unit: "m" },
    ],
  },
  bob: {
    tex: String.raw`h = \frac{r\,(2 + \cos t)}{2\sqrt{2\,(1 + \cos t)}}, \qquad \Delta h = r\Bigl(\frac34 - \frac{\sqrt2}{2}\Bigr)`,
    symbols: [
      { tex: "h", key: "oloid_h", unit: "m" },
      { tex: "t", key: "oloid_t", unit: "rad" },
      { tex: String.raw`\Delta h`, key: "oloid_dh", unit: "m" },
      { tex: "r", key: "oloid_r", unit: "m" },
    ],
  },
  advance: {
    tex: String.raw`\Delta x = 4\,I_A\bigl(\tfrac{2\pi}{3}\bigr)\,r = \frac{8\pi\sqrt3}{9}\,r, \qquad I_A\bigl(\tfrac{2\pi}{3}\bigr) = \frac{2\pi\sqrt3}{9}`,
    symbols: [
      { tex: String.raw`\Delta x`, key: "oloid_dx", unit: "m" },
      { tex: "I_A", key: "oloid_I" },
      { tex: "r", key: "oloid_r", unit: "m" },
    ],
  },
  level: {
    tex: String.raw`d = \sqrt2\,r: \qquad \Delta h = 0`,
    symbols: [
      { tex: "d", key: "oloid_d", unit: "m" },
      { tex: String.raw`\Delta h`, key: "oloid_dh", unit: "m" },
      { tex: "r", key: "oloid_r", unit: "m" },
    ],
  },
});
