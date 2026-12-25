import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./diver.json";
import { G, TIME } from "./symbols";

const D_RHO: CheckSymbol = { tex: String.raw`\rho`, key: "diver_rho", unit: "kg/m³" };
const D_VG: CheckSymbol = { tex: "V_g", key: "diver_Vg", unit: "m³" };
const D_V0: CheckSymbol = { tex: "V_0", key: "diver_V0", unit: "m³" };
const D_M: CheckSymbol = { tex: "m", key: "diver_m", unit: "kg" };
const D_P0: CheckSymbol = { tex: "p_0", key: "diver_p0", unit: "Pa" };
const D_DP: CheckSymbol = { tex: String.raw`\Delta p`, key: "diver_dp", unit: "Pa" };
const D_VSTAR: CheckSymbol = { tex: "V^*", key: "diver_Vstar", unit: "m³" };

export const CHECKS = exhibitChecks(cases, {
  reserve: {
    tex: String.raw`\Delta m = \rho\,(V_g + V_0) - m`,
    symbols: [{ tex: String.raw`\Delta m`, key: "diver_reserve", unit: "kg" }, D_RHO, D_VG, D_V0, D_M],
  },
  sinks_from_top: {
    tex: String.raw`p_0 V_0 = (p_0 + \Delta p)\,V^*, \qquad \rho\,(V_g + V^*) = m \;\Rightarrow\; \Delta p = \frac{p_0 V_0}{m/\rho - V_g} - p_0`,
    symbols: [D_P0, D_V0, D_DP, D_VSTAR, D_RHO, D_VG, D_M],
  },
  rises_from_bottom: {
    tex: String.raw`p_0 V_0 = (p_0 + \Delta p + \rho g H)\,V^* \;\Rightarrow\; \Delta p = \frac{p_0 V_0}{m/\rho - V_g} - p_0 - \rho g H`,
    symbols: [D_P0, D_V0, D_DP, D_RHO, G, { tex: "H", key: "diver_H", unit: "m" }, D_VSTAR, D_M, D_VG],
  },
  leaves_hover: {
    tex: String.raw`\delta z = \delta z_0 \cosh\!\left(\sqrt{k}\,t\right), \qquad k = \frac{\rho^2 g^2 V^*}{p^*\left(m + \tfrac12\rho\,(V_g + V^*)\right)}, \qquad p^* = p_0 + \Delta p + \rho g z^*`,
    symbols: [
      { tex: String.raw`\delta z`, key: "diver_dz", unit: "m" },
      TIME,
      { tex: "k", key: "diver_k", unit: "1/s²" },
      D_RHO,
      G,
      D_VSTAR,
      { tex: "p^*", key: "diver_pstar", unit: "Pa" },
      D_M,
      D_VG,
      D_P0,
      D_DP,
      { tex: "z^*", key: "diver_zstar", unit: "m" },
    ],
  },
});
