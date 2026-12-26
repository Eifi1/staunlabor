import { exhibitChecks } from "../check-types";
import cases from "./fourdegrees.json";

const TEMPERATURE = { tex: "T", key: "fourdegrees_T", unit: "°C" };
const LEVEL = { tex: "h", key: "fourdegrees_h", unit: "mm" };
const DENSITY = { tex: String.raw`\rho`, key: "fourdegrees_rho", unit: "kg/m³" };
const DENSEST = { tex: String.raw`\rho_\text{m}`, key: "fourdegrees_rhom", unit: "kg/m³" };
const GAMMA = { tex: String.raw`\gamma`, key: "fourdegrees_gamma", unit: "1/K" };
const ICE = { tex: String.raw`\rho_\text{i}`, key: "fourdegrees_rhoi", unit: "kg/m³" };
const WATER = { tex: String.raw`\rho_\text{w}`, key: "fourdegrees_rhow", unit: "kg/m³" };

export const CHECKS = exhibitChecks(cases, {
  quartz: {
    tex: String.raw`\frac{\mathrm{d}h}{\mathrm{d}T} = 0:\ T \approx 4\ ^\circ\text{C}`,
    symbols: [LEVEL, TEMPERATURE],
  },
  reading: {
    tex: String.raw`h_{12} - h_{4} = 67.2 - 3.3 = 63.9`,
    symbols: [{ tex: "h_{12},\\ h_{4}", key: "fourdegrees_h12", unit: "mm" }],
  },
  glass: {
    tex: String.raw`\frac{\mathrm{d}}{\mathrm{d}T}\,\frac{\rho_\text{m}}{\rho(T)} = \gamma`,
    symbols: [DENSITY, DENSEST, GAMMA, TEMPERATURE],
  },
  swells: {
    tex: String.raw`\Delta V = V_0\left(\frac{\rho_\text{m}}{\rho_\text{w}} - 1\right)`,
    symbols: [
      { tex: String.raw`\Delta V`, key: "fourdegrees_dV", unit: "mL" },
      { tex: "V_0", key: "fourdegrees_V0", unit: "mL" },
      DENSEST,
      WATER,
    ],
  },
  freezes: { tex: String.raw`\frac{\rho_\text{w}}{\rho_\text{i}} - 1`, symbols: [WATER, ICE] },
  lattice: {
    tex: String.raw`L = \sqrt{3}\,\sqrt[3]{\frac{m}{8\,\rho_\text{i}}}`,
    symbols: [{ tex: "L", key: "fourdegrees_L", unit: "Å" }, { tex: "m", key: "fourdegrees_m", unit: "kg" }, ICE],
  },
});
