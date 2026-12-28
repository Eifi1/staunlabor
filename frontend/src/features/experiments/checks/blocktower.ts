import { exhibitChecks } from "../check-types";
import cases from "./blocktower.json";

const ENERGY = { tex: "E", key: "blocktower_E", unit: "J" };
const MASS = { tex: "m", key: "blocktower_m", unit: "kg" };
const G = { tex: "g", key: "blocktower_g", unit: "m/s²" };
const HEIGHT = { tex: "h", key: "blocktower_h", unit: "m" };
const RAISED = { tex: String.raw`E = m\,g\,h`, symbols: [ENERGY, MASS, G, HEIGHT] };

export const CHECKS = exhibitChecks(cases, {
  tonne: RAISED,
  tower: RAISED,
  shaft: RAISED,
  bath: {
    tex: String.raw`Q = m_\text{w}\,c\,\Delta T`,
    symbols: [
      { tex: "Q", key: "blocktower_Q", unit: "J" },
      { tex: String.raw`m_\text{w}`, key: "blocktower_mw", unit: "kg" },
      { tex: "c", key: "blocktower_c", unit: "J/(kg·K)" },
      { tex: String.raw`\Delta T`, key: "blocktower_dT", unit: "K" },
    ],
  },
  cell: {
    tex: String.raw`h = \frac{e}{g}`,
    symbols: [HEIGHT, { tex: "e", key: "blocktower_e", unit: "J/kg" }, G],
  },
  night: {
    tex: String.raw`N = \left\lceil \frac{P\,T}{\eta_\downarrow\,m\,g\,h} \right\rceil`,
    symbols: [
      { tex: "N", key: "blocktower_N" },
      { tex: "P", key: "blocktower_P", unit: "W" },
      { tex: "T", key: "blocktower_T", unit: "s" },
      { tex: String.raw`\eta_\downarrow`, key: "blocktower_down" },
      MASS,
      G,
      HEIGHT,
    ],
  },
});
