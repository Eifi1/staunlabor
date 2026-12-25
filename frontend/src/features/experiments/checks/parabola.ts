import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./parabola.json";
import { G, TAU, TIME } from "./symbols";

const FILL: CheckSymbol = { tex: "h", key: "fill_depth", unit: "m" };
const VESSEL_R: CheckSymbol = { tex: "R", key: "vessel_radius", unit: "m" };
const RATE: CheckSymbol = { tex: String.raw`\omega`, key: "vessel_rate", unit: "1/s" };
const ALPHA: CheckSymbol = { tex: String.raw`\alpha`, key: "steepness", unit: "1/m" };

export const CHECKS = exhibitChecks(cases, {
  centre: {
    tex: String.raw`z(r) = \alpha\,r^2 + d, \qquad \alpha = \frac{\omega^2}{2g}, \qquad d = h - \frac{\omega^2 R^2}{4g}`,
    symbols: [
      { tex: "z(r)", key: "surface_height", unit: "m" },
      { tex: "r", key: "axis_distance", unit: "m" },
      ALPHA,
      { tex: "d", key: "centre_depth", unit: "m" },
      RATE,
      G,
      FILL,
      VESSEL_R,
    ],
  },
  dry_rate: {
    tex: String.raw`\omega_1 = \frac{2}{R}\sqrt{h\,g}`,
    symbols: [{ tex: String.raw`\omega_1`, key: "dry_rate", unit: "1/s" }, VESSEL_R, FILL, G],
  },
  dry_rim: {
    tex: String.raw`z(R) = \alpha\,\left(R^2 - \delta^2\right), \qquad \delta = R\sqrt{1 - \frac{2\sqrt{h\,g}}{R\,\omega}}, \qquad \alpha = \frac{\omega^2}{2g}`,
    symbols: [
      { tex: "z(R)", key: "rim_height", unit: "m" },
      ALPHA,
      VESSEL_R,
      { tex: String.raw`\delta`, key: "dry_radius", unit: "m" },
      FILL,
      G,
      RATE,
    ],
  },
  mirror: {
    tex: String.raw`f = \frac{r^2}{4D} = \frac{1}{4\alpha} = \frac{g}{2\,\omega^2}, \qquad D = \alpha\,r^2`,
    symbols: [
      { tex: "f", key: "focus", unit: "m" },
      { tex: "r", key: "axis_distance", unit: "m" },
      { tex: "D", key: "dish_depth", unit: "m" },
      ALPHA,
      G,
      RATE,
    ],
  },
  spin_up: {
    tex: String.raw`\frac{\omega(t)}{\omega_v} = 1 - e^{-t/\tau}, \qquad \tau = \frac{h}{\sqrt{\nu\,\omega_v}}`,
    symbols: [
      { tex: String.raw`\omega(t)`, key: "water_rate", unit: "1/s" },
      { tex: String.raw`\omega_v`, key: "vessel_rate", unit: "1/s" },
      TIME,
      TAU,
      FILL,
      { tex: String.raw`\nu`, key: "nu", unit: "m²/s" },
    ],
  },
});
