import { exhibitChecks } from "../check-types";
import cases from "./hummingbird.json";

const MASS = { tex: "m", key: "hummingbird_m", unit: "kg" };
const GRAVITY = { tex: "g", key: "hummingbird_g", unit: "m/s²" };
const AIR = { tex: String.raw`\rho`, key: "hummingbird_rho", unit: "kg/m³" };
const BEATS = {
  tex: String.raw`f = \frac{m^{3/8}\,g^{1/2}}{b^{23/24}\,S^{1/3}\,\rho^{3/8}}`,
  symbols: [
    { tex: "f", key: "hummingbird_f", unit: "1/s" },
    MASS,
    GRAVITY,
    { tex: "b", key: "hummingbird_b", unit: "m" },
    { tex: "S", key: "hummingbird_S", unit: "m²" },
    AIR,
  ],
};

export const CHECKS = exhibitChecks(cases, {
  swan: BEATS,
  power: {
    tex: String.raw`P = k\,\frac{(m\,g)^{3/2}}{\sqrt{2\,\rho\,\Phi R^2}}`,
    symbols: [
      { tex: "P", key: "hummingbird_P", unit: "W" },
      { tex: "k", key: "hummingbird_k" },
      MASS,
      GRAVITY,
      AIR,
      { tex: String.raw`\Phi`, key: "hummingbird_Phi", unit: "rad" },
      { tex: "R", key: "hummingbird_R", unit: "m" },
    ],
  },
  limit: {
    tex: String.raw`W_\text{max} = \frac{\sigma\,\varepsilon}{\rho_M}`,
    symbols: [
      { tex: String.raw`W_\text{max}`, key: "hummingbird_Wmax", unit: "J/kg" },
      { tex: String.raw`\sigma`, key: "hummingbird_sigma", unit: "Pa" },
      { tex: String.raw`\varepsilon`, key: "hummingbird_epsilon" },
      { tex: String.raw`\rho_M`, key: "hummingbird_rhoM", unit: "kg/m³" },
    ],
  },
  twice: {
    tex: String.raw`\frac{W'}{W} = \frac{P'/m'}{P/m}\,\frac{f}{f'} = \sqrt{2}\cdot\sqrt{2}`,
    symbols: [
      { tex: "W", key: "hummingbird_W", unit: "J/kg" },
      { tex: "P", key: "hummingbird_P", unit: "W" },
      MASS,
      { tex: "f", key: "hummingbird_f", unit: "1/s" },
      { tex: "'", key: "hummingbird_prime" },
    ],
  },
  day: {
    tex: String.raw`\ln E = 2.04 + 0.96\,\ln M`,
    symbols: [
      { tex: "E", key: "hummingbird_E", unit: "kJ" },
      { tex: "M", key: "hummingbird_M", unit: "g" },
    ],
  },
});
