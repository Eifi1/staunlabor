import { exhibitChecks } from "../check-types";
import cases from "./emptyforce.json";

const PRESSURE = { tex: "P", key: "emptyforce_pressure", unit: "Pa" };
const GAP = { tex: "d", key: "emptyforce_gap", unit: "m" };
const PLANCK = { tex: "h", key: "emptyforce_planck", unit: "J·s" };
const LIGHT = { tex: "c", key: "emptyforce_light", unit: "m/s" };
const KEPT = { tex: String.raw`\eta`, key: "emptyforce_kept" };
const PLASMA = { tex: String.raw`\lambda_P`, key: "emptyforce_plasma", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  micron: {
    tex: String.raw`F = \frac{\pi h c}{480\,d^4}\,A`,
    symbols: [
      { tex: "F", key: "emptyforce_force", unit: "N" },
      PLANCK,
      LIGHT,
      GAP,
      { tex: "A", key: "emptyforce_area", unit: "m²" },
    ],
  },
  atmosphere: {
    tex: String.raw`P = \frac{\pi h c}{480\,d^4}`,
    symbols: [PRESSURE, PLANCK, LIGHT, GAP],
  },
  measured: {
    tex: String.raw`P = \frac{K}{d^4}`,
    symbols: [PRESSURE, { tex: "K", key: "emptyforce_coefficient", unit: "N·m²" }, GAP],
  },
  gold: {
    tex: String.raw`\eta = \frac{P_{\text{Au}}}{P}`,
    symbols: [KEPT, { tex: String.raw`P_{\text{Au}}`, key: "emptyforce_gold", unit: "Pa" }, PRESSURE],
  },
  far: {
    tex: String.raw`\eta \approx 1 - \frac{8}{3\pi}\,\frac{\lambda_P}{d}`,
    symbols: [KEPT, PLASMA, GAP],
  },
  hanging: {
    tex: String.raw`d = \left(\frac{\pi h c}{480\,\rho\,g\,t}\right)^{1/4}`,
    symbols: [
      GAP,
      PLANCK,
      LIGHT,
      { tex: String.raw`\rho`, key: "emptyforce_density", unit: "kg/m³" },
      { tex: "g", key: "emptyforce_gravity", unit: "m/s²" },
      { tex: "t", key: "emptyforce_thickness", unit: "m" },
    ],
  },
});
