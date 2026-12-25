import { exhibitChecks } from "../check-types";
import cases from "./boomerang.json";

export const CHECKS = exhibitChecks(cases, {
  radius: {
    tex: String.raw`R = \frac{4J}{\rho\,C\,\pi a^4}\,, \qquad J = \tfrac{1}{3}\,m a^2`,
    symbols: [
      { tex: "R", key: "boomerang_R", unit: "m" },
      { tex: "J", key: "boomerang_J", unit: "kg·m²" },
      { tex: String.raw`\rho`, key: "boomerang_rho", unit: "kg/m³" },
      { tex: "C", key: "boomerang_C" },
      { tex: "a", key: "boomerang_a", unit: "m" },
      { tex: "m", key: "boomerang_m", unit: "kg" },
    ],
  },
  any_throw: {
    tex: String.raw`\frac{V}{\Omega} = R`,
    symbols: [
      { tex: "V", key: "boomerang_V", unit: "m/s" },
      { tex: String.raw`\Omega`, key: "boomerang_Omega", unit: "rad/s" },
      { tex: "R", key: "boomerang_R", unit: "m" },
    ],
  },
  lift: {
    tex: String.raw`F = \tfrac{1}{4}\,\rho\,\big(V^2 + a^2\omega^2\big)\,C\,\pi a^2`,
    symbols: [
      { tex: "F", key: "boomerang_F", unit: "N" },
      { tex: String.raw`\rho`, key: "boomerang_rho", unit: "kg/m³" },
      { tex: "V", key: "boomerang_V", unit: "m/s" },
      { tex: "a", key: "boomerang_a", unit: "m" },
      { tex: String.raw`\omega`, key: "boomerang_omega", unit: "rad/s" },
      { tex: "C", key: "boomerang_C" },
    ],
  },
  flick: {
    tex: String.raw`n = \frac{\sqrt{2}\,V}{2\pi a}`,
    symbols: [
      { tex: "n", key: "boomerang_n", unit: "1/s" },
      { tex: "V", key: "boomerang_V", unit: "m/s" },
      { tex: "a", key: "boomerang_a", unit: "m" },
    ],
  },
  strips: {
    tex: String.raw`\mathrm{d}F = \tfrac{1}{2}\,\rho\,C\,U^2\,\mathrm{d}A`,
    symbols: [
      { tex: String.raw`\mathrm{d}F`, key: "boomerang_dF", unit: "N" },
      { tex: String.raw`\rho`, key: "boomerang_rho", unit: "kg/m³" },
      { tex: "C", key: "boomerang_C" },
      { tex: "U", key: "boomerang_U", unit: "m/s" },
      { tex: String.raw`\mathrm{d}A`, key: "boomerang_dA", unit: "m²" },
    ],
  },
});
