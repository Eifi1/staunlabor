import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./cone.json";
import { G, INERTIA, MASS_WHEEL, V } from "./symbols";

const DELTA: CheckSymbol = { tex: String.raw`\delta`, key: "delta_cone", unit: "°" };
const ALPHA_CONE: CheckSymbol = { tex: String.raw`\alpha`, key: "alpha_cone", unit: "°" };
const BETA_RAIL: CheckSymbol = { tex: String.raw`\beta`, key: "beta_rail", unit: "°" };
const GAMMA_RAIL: CheckSymbol = { tex: String.raw`\gamma`, key: "gamma_rail", unit: "°" };
const DZ_AXIS: CheckSymbol = { tex: String.raw`\Delta z`, key: "dz_axis", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  axis_path: {
    tex: String.raw`\sin\delta = \tan\beta\,\cos\gamma\,\tan\alpha, \qquad \Delta z = l\,\tan(\delta - \gamma)`,
    symbols: [DELTA, BETA_RAIL, GAMMA_RAIL, ALPHA_CONE, DZ_AXIS, { tex: "l", key: "l_rails", unit: "m" }],
  },
  threshold: {
    tex: String.raw`\sin(\delta - \gamma) = 0 \;\Rightarrow\; \tan\gamma^* = \tan\alpha\,\tan\beta`,
    symbols: [DELTA, GAMMA_RAIL, { tex: String.raw`\gamma^*`, key: "gamma_star", unit: "°" }, ALPHA_CONE, BETA_RAIL],
  },
  speed: {
    tex: String.raw`\tfrac12\left(1 + \frac{I}{M a^2}\right)v^2 = g\,\Delta z, \qquad I = \tfrac{3}{10}\,M R^2`,
    symbols: [
      INERTIA,
      MASS_WHEEL,
      { tex: "a", key: "a_roll", unit: "m" },
      V,
      G,
      DZ_AXIS,
      { tex: "R", key: "radius_cone", unit: "m" },
    ],
  },
});
