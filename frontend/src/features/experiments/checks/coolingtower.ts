import { exhibitChecks } from "../check-types";
import cases from "./coolingtower.json";

const HEAT = [
  { tex: "Q", key: "coolingtower_Q", unit: "W" },
  { tex: "P", key: "coolingtower_P", unit: "W" },
];
const LIMIT = [
  { tex: String.raw`\eta_\text{max}`, key: "coolingtower_limit" },
  { tex: String.raw`T_\text{c}`, key: "coolingtower_Tc", unit: "K" },
  { tex: String.raw`T_\text{h}`, key: "coolingtower_Th", unit: "K" },
];
const DENSITY = { tex: String.raw`\varrho\,c`, key: "coolingtower_rhoc", unit: "J/(m³·K)" };
const FLOW = { tex: String.raw`\dot V`, key: "coolingtower_V", unit: "m³/s" };
const WARMER = { tex: String.raw`\Delta T`, key: "coolingtower_dT", unit: "K" };

export const CHECKS = exhibitChecks(cases, {
  coal: { tex: String.raw`\eta_\text{max} = 1 - \frac{T_\text{c}}{T_\text{h}}`, symbols: LIMIT },
  beznau: {
    tex: String.raw`\Delta T = \frac{Q - P}{\varrho\,c\,\dot V}`,
    symbols: [WARMER, ...HEAT, DENSITY, FLOW],
  },
  loop: {
    tex: String.raw`Q - P = \varrho\,c\,\dot V\,\Delta T`,
    symbols: [...HEAT, DENSITY, FLOW, WARMER],
  },
  water: {
    tex: String.raw`w = \frac{x\,(Q - P)}{L\,P}`,
    symbols: [
      { tex: "w", key: "coolingtower_w", unit: "kg/J" },
      { tex: "x", key: "coolingtower_x" },
      ...HEAT,
      { tex: "L", key: "coolingtower_L", unit: "J/kg" },
    ],
  },
  half: { tex: String.raw`T_\text{h} = 2\,T_\text{c} \;\Rightarrow\; \eta_\text{max} = \tfrac{1}{2}`, symbols: LIMIT },
});
