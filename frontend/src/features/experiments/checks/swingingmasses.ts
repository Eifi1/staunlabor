import { exhibitChecks } from "../check-types";
import cases from "./swingingmasses.json";

const LIGHT = { tex: "m", key: "swingingmasses_m", unit: "kg" };
const HEAVY = { tex: "M", key: "swingingmasses_M", unit: "kg" };
const GRAVITY = { tex: "g", key: "swingingmasses_g", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  hanging: {
    tex: String.raw`t = \sqrt{\frac{2\,s}{g}\cdot\frac{M + m}{M - m}}`,
    symbols: [
      { tex: "t", key: "swingingmasses_t", unit: "s" },
      { tex: "s", key: "swingingmasses_s", unit: "m" },
      GRAVITY,
      HEAVY,
      LIGHT,
    ],
  },
  one_path: {
    tex: String.raw`\frac{M}{m} = 1.665`,
    symbols: [HEAVY, LIGHT],
  },
  loops: {
    tex: String.raw`r(\tau) = r(0)`,
    symbols: [
      { tex: "r", key: "swingingmasses_r", unit: "m" },
      { tex: String.raw`\tau`, key: "swingingmasses_tau", unit: "s" },
    ],
  },
  taut: {
    tex: String.raw`\frac{T}{m\,g} = \frac{2\,M}{M + m}`,
    symbols: [{ tex: "T", key: "swingingmasses_T", unit: "N" }, LIGHT, GRAVITY, HEAVY],
  },
  mean: {
    tex: String.raw`\frac{\overline{T}}{m\,g} = \frac{M}{m}`,
    symbols: [{ tex: String.raw`\overline{T}`, key: "swingingmasses_mean", unit: "N" }, LIGHT, GRAVITY, HEAVY],
  },
  small: {
    tex: String.raw`\frac{M}{m} = 1 + \frac{\theta_0^2}{4}`,
    symbols: [HEAVY, LIGHT, { tex: String.raw`\theta_0`, key: "swingingmasses_theta0", unit: "rad" }],
  },
});
