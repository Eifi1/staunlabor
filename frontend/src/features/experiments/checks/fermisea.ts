import { exhibitChecks } from "../check-types";
import cases from "./fermisea.json";

const EDGE = { tex: "E_F", key: "fermisea_edge", unit: "J" };
const DENSITY = { tex: "n", key: "fermisea_density", unit: "1/m³" };
const MASS = { tex: "m", key: "fermisea_mass", unit: "kg" };
const HBAR = { tex: String.raw`\hbar`, key: "fermisea_hbar", unit: "J·s" };
const BOLTZMANN = { tex: "k", key: "fermisea_boltzmann", unit: "J/K" };
const KELVIN = { tex: "T", key: "fermisea_kelvin", unit: "K" };
const EDGE_KELVIN = { tex: "T_F", key: "fermisea_edge_kelvin", unit: "K" };

export const CHECKS = exhibitChecks(cases, {
  edge: {
    tex: String.raw`E_F = \frac{\hbar^2}{2m}\left(3\pi^2 n\right)^{2/3}`,
    symbols: [EDGE, HBAR, MASS, DENSITY],
  },
  speed: {
    tex: String.raw`v_F = \sqrt{\frac{2E_F}{m}}`,
    symbols: [{ tex: "v_F", key: "fermisea_top", unit: "m/s" }, EDGE, MASS],
  },
  kelvin: {
    tex: String.raw`T_F = \frac{E_F}{k}`,
    symbols: [EDGE_KELVIN, EDGE, BOLTZMANN],
  },
  average: {
    tex: String.raw`\frac{\bar E}{E_F} = \frac35`,
    symbols: [{ tex: String.raw`\bar E`, key: "fermisea_average", unit: "J" }, EDGE],
  },
  heat: {
    tex: String.raw`\gamma = \frac{\pi^2}{2}\,\frac{R}{T_F}`,
    symbols: [
      { tex: String.raw`\gamma`, key: "fermisea_gamma", unit: "J/(mol·K²)" },
      { tex: "R", key: "fermisea_gas", unit: "J/(mol·K)" },
      EDGE_KELVIN,
    ],
  },
  above: {
    tex: String.raw`p = \frac32\,\ln 2\cdot\frac{T}{T_F}`,
    symbols: [{ tex: "p", key: "fermisea_above" }, KELVIN, EDGE_KELVIN],
  },
});
