import { exhibitChecks } from "../check-types";
import cases from "./propeller.json";

const POWER = { tex: "P", key: "propeller_P", unit: "W" };
const THRUST = { tex: "T", key: "propeller_T", unit: "N" };
const DENSITY = { tex: String.raw`\rho`, key: "propeller_rho", unit: "kg/m³" };
const AREA = { tex: "A", key: "propeller_A", unit: "m²" };
const TRAVEL = { tex: "V", key: "propeller_V", unit: "m/s" };
const ADDED = { tex: "v", key: "propeller_v", unit: "m/s" };

/** The least power under way, as the textbook's example works it out. */
const UNDER_WAY = {
  tex: String.raw`\begin{gathered}P = T\,(V + v) \\ v = \tfrac12\Bigl(\sqrt{V^2 + \tfrac{2T}{\rho A}} - V\Bigr)\end{gathered}`,
  symbols: [POWER, THRUST, TRAVEL, ADDED, DENSITY, AREA],
};

export const CHECKS = exhibitChecks(cases, {
  static: {
    tex: String.raw`P = T\,\sqrt{\frac{T}{2\,\rho\,A}}`,
    symbols: [POWER, THRUST, DENSITY, AREA],
  },
  flight: UNDER_WAY,
  small: UNDER_WAY,
  large: UNDER_WAY,
  boat: {
    tex: String.raw`\eta = \frac{2}{1 + \sqrt{\frac{T}{\frac12\,\rho\,A\,V^2} + 1}}`,
    symbols: [{ tex: String.raw`\eta`, key: "propeller_eta", unit: "%" }, THRUST, DENSITY, AREA, TRAVEL],
  },
  fourfold: {
    tex: String.raw`P_4 = \sqrt{\frac{T^3}{2\,\rho\cdot 4A}} = \frac{P}{2}`,
    symbols: [{ tex: "P_4", key: "propeller_P4", unit: "W" }, THRUST, DENSITY, AREA, POWER],
  },
});
