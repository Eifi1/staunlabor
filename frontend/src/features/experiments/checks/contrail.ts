import { exhibitChecks } from "../check-types";
import cases from "./contrail.json";

const G = { tex: "G", key: "contrail_G", unit: "Pa/K" };
const TL = { tex: "T_L", key: "contrail_TL", unit: "°C" };
const Q = { tex: "Q", key: "contrail_Q", unit: "J/kg" };
const CP = { tex: "c_p", key: "contrail_cp", unit: "J/(kg·K)" };
const ETA = { tex: String.raw`\eta`, key: "contrail_eta" };

const LOWEST = {
  tex: "T_L(z) = T_G(G, U)",
  symbols: [
    TL,
    { tex: "z", key: "contrail_z", unit: "km" },
    { tex: "T_G", key: "contrail_TG", unit: "°C" },
    G,
    { tex: "U", key: "contrail_U", unit: "%" },
  ],
};
const APART = {
  tex: String.raw`\Delta z = z(\eta_A) - z(\eta_B)`,
  symbols: [
    { tex: String.raw`\Delta z`, key: "contrail_dz", unit: "m" },
    { tex: "z", key: "contrail_z", unit: "km" },
    { tex: String.raw`\eta_A,\ \eta_B`, key: "contrail_etas" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  low_wet: LOWEST,
  low_dry: LOWEST,
  apart: APART,
  future: APART,
  slope: {
    tex: String.raw`G = \frac{E\,p\,c_p}{\varepsilon\,Q\,(1 - \eta)}`,
    symbols: [
      G,
      { tex: "E", key: "contrail_E", unit: "kg/kg" },
      { tex: "p", key: "contrail_p", unit: "Pa" },
      CP,
      { tex: String.raw`\varepsilon`, key: "contrail_eps" },
      Q,
      ETA,
    ],
  },
  gone: {
    tex: String.raw`\begin{gathered} e_E(T_L + \Delta T) = G\,\Delta T \\ t = \left(\frac{Q\,(1 - \eta)}{7000\,c_p\,\Delta T}\right)^{1.25} \end{gathered}`,
    symbols: [
      { tex: "e_E", key: "contrail_eE", unit: "Pa" },
      TL,
      { tex: String.raw`\Delta T`, key: "contrail_dT", unit: "K" },
      G,
      { tex: "t", key: "contrail_t", unit: "s" },
      Q,
      ETA,
      CP,
    ],
  },
});
