import { exhibitChecks } from "../check-types";
import cases from "./uraniumpellet.json";

const HEAT = { tex: "Q", key: "uraniumpellet_Q", unit: "GJ" };
const MASS = { tex: String.raw`m_\mathrm{U}`, key: "uraniumpellet_mU", unit: "g" };
const BURNUP = { tex: "B", key: "uraniumpellet_B", unit: "GWd/t" };
const FISSION = { tex: String.raw`E_\mathrm{S}`, key: "uraniumpellet_ES", unit: "J" };
const AVOGADRO = { tex: String.raw`N_\mathrm{A}`, key: "uraniumpellet_NA", unit: "1/mol" };

export const CHECKS = exhibitChecks(cases, {
  ten_grams: {
    tex: String.raw`Q = m_\mathrm{U}\,B`,
    symbols: [HEAT, MASS, BURNUP],
  },
  share: {
    tex: String.raw`s = \frac{B\,M}{N_\mathrm{A}\,E_\mathrm{S}}`,
    symbols: [
      { tex: "s", key: "uraniumpellet_s" },
      BURNUP,
      { tex: "M", key: "uraniumpellet_M", unit: "g/mol" },
      AVOGADRO,
      FISSION,
    ],
  },
  atom: {
    tex: String.raw`k = \frac{N_\mathrm{A}\,E_\mathrm{S}}{E_\mathrm{C}}`,
    symbols: [
      { tex: "k", key: "uraniumpellet_k" },
      AVOGADRO,
      FISSION,
      { tex: String.raw`E_\mathrm{C}`, key: "uraniumpellet_EC", unit: "J/mol" },
    ],
  },
  plant: {
    tex: String.raw`Q = \frac{m_\mathrm{U}}{m_\mathrm{R}}\,P\,t`,
    symbols: [
      HEAT,
      MASS,
      { tex: String.raw`m_\mathrm{R}`, key: "uraniumpellet_mR", unit: "g" },
      { tex: "P", key: "uraniumpellet_P", unit: "GW" },
      { tex: "t", key: "uraniumpellet_t", unit: "s" },
    ],
  },
  household: {
    tex: String.raw`n = \frac{W}{\eta\,Q}`,
    symbols: [
      { tex: "n", key: "uraniumpellet_n" },
      { tex: "W", key: "uraniumpellet_W", unit: "GJ" },
      { tex: String.raw`\eta`, key: "uraniumpellet_eta" },
      HEAT,
    ],
  },
  one_tonne: {
    tex: String.raw`m_\mathrm{K} = \frac{1000\,Q}{H}`,
    symbols: [
      { tex: String.raw`m_\mathrm{K}`, key: "uraniumpellet_mK", unit: "kg" },
      HEAT,
      { tex: "H", key: "uraniumpellet_H", unit: "MJ/kg" },
    ],
  },
});
