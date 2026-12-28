import { exhibitChecks } from "../check-types";
import cases from "./antimatter.json";

const M = { tex: "m", key: "antimatter_m", unit: "kg" };
const C = { tex: "c", key: "antimatter_c", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  gram: {
    tex: String.raw`E = 2\,m c^2`,
    symbols: [{ tex: "E", key: "antimatter_E", unit: "J" }, M, C],
  },
  photon: {
    tex: String.raw`E_\gamma = m_e c^2`,
    symbols: [
      { tex: String.raw`E_\gamma`, key: "antimatter_Eg", unit: "MeV" },
      { tex: "m_e", key: "antimatter_me", unit: "MeV/c²" },
      C,
    ],
  },
  year: {
    tex: String.raw`E = R\,t\,m_p c^2`,
    symbols: [
      { tex: "E", key: "antimatter_Eown", unit: "J" },
      { tex: "R", key: "antimatter_R", unit: "1/h" },
      { tex: "t", key: "antimatter_t", unit: "h" },
      { tex: "m_p", key: "antimatter_mp", unit: "kg" },
      C,
    ],
  },
  lamp: {
    tex: String.raw`t = \frac{m c^2}{P}`,
    symbols: [{ tex: "t", key: "antimatter_tl", unit: "s" }, M, C, { tex: "P", key: "antimatter_P", unit: "W" }],
  },
  gamma: {
    tex: String.raw`g = \frac{n_0}{n_\pm + n_0}`,
    symbols: [
      { tex: "g", key: "antimatter_g" },
      { tex: "n_0", key: "antimatter_n0" },
      { tex: String.raw`n_\pm`, key: "antimatter_nc" },
    ],
  },
  neutrinos: {
    tex: String.raw`w = \frac{n_\pm}{n_\pm + n_0}\,k`,
    symbols: [
      { tex: "w", key: "antimatter_w" },
      { tex: String.raw`n_\pm`, key: "antimatter_nc" },
      { tex: "n_0", key: "antimatter_n0" },
      { tex: "k", key: "antimatter_k" },
    ],
  },
});
