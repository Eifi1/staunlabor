import { exhibitChecks } from "../check-types";
import cases from "./countatoms.json";

const VOLUME = { tex: "V", key: "countatoms_V", unit: "m³" };
const DIAMETER = { tex: "d", key: "countatoms_d", unit: "m" };
const MASS = { tex: "m", key: "countatoms_m", unit: "kg" };
const DENSITY = { tex: String.raw`\rho`, key: "countatoms_rho", unit: "kg/m³" };
const MOLAR = { tex: "M", key: "countatoms_M", unit: "kg/mol" };
const AVOGADRO = { tex: String.raw`N_\mathrm{A}`, key: "countatoms_NA", unit: "1/mol" };

export const CHECKS = exhibitChecks(cases, {
  volume: { tex: String.raw`V = \frac{\pi\,d^3}{6}`, symbols: [VOLUME, DIAMETER] },
  mass: { tex: String.raw`m = \rho\,\frac{\pi\,d^3}{6}`, symbols: [MASS, DENSITY, DIAMETER] },
  avogadro: {
    tex: String.raw`N_\mathrm{A} = \frac{8\,M}{\rho\,a^3}`,
    symbols: [AVOGADRO, MOLAR, DENSITY, { tex: "a", key: "countatoms_a", unit: "m" }],
  },
  reading: {
    tex: String.raw`\frac{u_V}{V} = \frac{3\,u_d}{d}`,
    symbols: [
      { tex: "u_V", key: "countatoms_uV", unit: "m³" },
      VOLUME,
      { tex: "u_d", key: "countatoms_ud", unit: "m" },
      DIAMETER,
    ],
  },
  weight: {
    tex: String.raw`N = \frac{m}{M}\,N_\mathrm{A}`,
    symbols: [{ tex: "N", key: "countatoms_N" }, MASS, MOLAR, AVOGADRO],
  },
});
