import { exhibitChecks } from "../check-types";
import cases from "./cloudcharge.json";

const v = { tex: "v", key: "cloudcharge_v", unit: "m/s" };
const D = { tex: "D", key: "cloudcharge_D", unit: "m" };
const q = { tex: "q", key: "cloudcharge_q", unit: "C" };
const G = { tex: "G", key: "cloudcharge_G", unit: "C/(m³·s)" };
const E = { tex: "E", key: "cloudcharge_E", unit: "V/m" };

export const CHECKS = exhibitChecks(cases, {
  fall: {
    tex: String.raw`v = \sqrt{\frac{4\,g\,\varrho_g\,D}{3\,c\,\varrho}}`,
    symbols: [
      v,
      { tex: "g", key: "cloudcharge_g", unit: "m/s²" },
      { tex: String.raw`\varrho_g`, key: "cloudcharge_rhog", unit: "kg/m³" },
      D,
      { tex: "c", key: "cloudcharge_c" },
      { tex: String.raw`\varrho`, key: "cloudcharge_rho", unit: "kg/m³" },
    ],
  },
  rate: {
    tex: String.raw`G = \frac{\pi}{4}\,D^2\,v\,N_e\,P\,N_g\,q`,
    symbols: [
      G,
      D,
      v,
      { tex: "N_e", key: "cloudcharge_Ne", unit: "1/m³" },
      { tex: "P", key: "cloudcharge_P" },
      { tex: "N_g", key: "cloudcharge_Ng", unit: "1/m³" },
      q,
    ],
  },
  neutral: {
    tex: String.raw`\begin{gathered} q = 0 \\ T = T_r \end{gathered}`,
    symbols: [q, { tex: "T", key: "cloudcharge_T", unit: "°C" }, { tex: "T_r", key: "cloudcharge_Tr", unit: "°C" }],
  },
  first: {
    tex: String.raw`\begin{gathered} \sum_i \frac{\sigma_i\,k_i}{2\,\varepsilon_0} = E \\ k_i = 1 - \frac{a_i}{\sqrt{a_i^2 + R^2}} \end{gathered}`,
    symbols: [
      { tex: String.raw`\sigma_i`, key: "cloudcharge_sigmai", unit: "C/m²" },
      { tex: "k_i", key: "cloudcharge_ki" },
      { tex: String.raw`\varepsilon_0`, key: "cloudcharge_eps0", unit: "F/m" },
      E,
      { tex: "a_i", key: "cloudcharge_ai", unit: "m" },
      { tex: "R", key: "cloudcharge_R", unit: "m" },
    ],
  },
  bolt: {
    tex: String.raw`Q = 0.4\,Q_g`,
    symbols: [
      { tex: "Q", key: "cloudcharge_Q", unit: "C" },
      { tex: "Q_g", key: "cloudcharge_Qg", unit: "C" },
    ],
  },
});
