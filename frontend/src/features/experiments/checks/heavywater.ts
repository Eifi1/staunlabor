import { exhibitChecks } from "../check-types";
import cases from "./heavywater.json";

const HEAVY_ICE = { tex: String.raw`\rho_\mathrm{D}`, key: "heavywater_rho_D", unit: "kg/m³" };
const ICE = { tex: String.raw`\rho_\mathrm{H}`, key: "heavywater_rho_H", unit: "kg/m³" };
const WATER = { tex: String.raw`\rho_\mathrm{W}`, key: "heavywater_rho_W", unit: "kg/m³" };
const HEAVY_M = { tex: String.raw`M_\mathrm{D}`, key: "heavywater_M_D", unit: "g/mol" };
const LIGHT_M = { tex: String.raw`M_\mathrm{H}`, key: "heavywater_M_H", unit: "g/mol" };
const HEAVY_V = { tex: String.raw`V_\mathrm{D}`, key: "heavywater_V_D", unit: "cm³/mol" };
const LIGHT_V = { tex: String.raw`V_\mathrm{H}`, key: "heavywater_V_H", unit: "cm³/mol" };

export const CHECKS = exhibitChecks(cases, {
  heavy_ice: {
    tex: String.raw`\rho_\mathrm{D} = \frac{M_\mathrm{D}}{V_\mathrm{D}}`,
    symbols: [HEAVY_ICE, HEAVY_M, HEAVY_V],
  },
  places: {
    tex: String.raw`\rho_\mathrm{D} \approx \frac{M_\mathrm{D}}{M_\mathrm{H}}\,\rho_\mathrm{H}`,
    symbols: [HEAVY_ICE, HEAVY_M, LIGHT_M, ICE],
  },
  denser: {
    tex: String.raw`\frac{\rho_\mathrm{HW}}{\rho_\mathrm{W}} - 1`,
    symbols: [{ tex: String.raw`\rho_\mathrm{HW}`, key: "heavywater_rho_HW", unit: "kg/m³" }, WATER],
  },
  semiheavy: {
    tex: String.raw`\rho = \frac{M_\mathrm{H} + M_\mathrm{D}}{V_\mathrm{H} + V_\mathrm{D}}`,
    symbols: [{ tex: String.raw`\rho`, key: "heavywater_rho", unit: "g/cm³" }, LIGHT_M, HEAVY_M, LIGHT_V, HEAVY_V],
  },
  half: {
    tex: String.raw`2\,d\,(1 - d), \quad d = \tfrac{1}{2}`,
    symbols: [{ tex: "d", key: "heavywater_d" }],
  },
  ordinary: {
    tex: String.raw`1 - \frac{\rho_\mathrm{H}}{\rho_\mathrm{W}}`,
    symbols: [ICE, WATER],
  },
});
