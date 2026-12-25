import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./polarizer.json";

const POL_I: CheckSymbol = { tex: "I", key: "pol_I", unit: "W/m²" };
const POL_I0: CheckSymbol = { tex: "I_0", key: "pol_I0", unit: "W/m²" };
const POL_I1: CheckSymbol = { tex: "I_1", key: "pol_I1", unit: "W/m²" };
const POL_I3: CheckSymbol = { tex: "I_3", key: "pol_I3", unit: "W/m²" };
const POL_IL: CheckSymbol = { tex: "I_L", key: "pol_IL", unit: "W/m²" };
const POL_THETA: CheckSymbol = { tex: String.raw`\theta`, key: "pol_theta", unit: "°" };
const POL_K1: CheckSymbol = { tex: "k_1", key: "pol_k1" };
const POL_K2: CheckSymbol = { tex: "k_2", key: "pol_k2" };

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`\frac{I_1}{I_L} = \frac12`,
    symbols: [POL_I1, POL_IL],
  },
  malus: {
    tex: String.raw`I = I_0\,\cos^2\theta, \qquad \theta = 30^\circ`,
    symbols: [POL_I, POL_I0, POL_THETA],
  },
  crossed: {
    tex: String.raw`I = I_0\,\cos^2 90^\circ = 0`,
    symbols: [POL_I, POL_I0],
  },
  third: {
    tex: String.raw`I_3 = \tfrac12\cdot\tfrac12\cdot\tfrac12\,I_L = \tfrac18\,I_L`,
    symbols: [POL_I3, POL_IL],
  },
  slanted: {
    tex: String.raw`I_3 = \tfrac12\,I_L\,\cos^2 30^\circ\,\cos^2 60^\circ = \tfrac{3}{32}\,I_L`,
    symbols: [POL_I3, POL_IL],
  },
  many: {
    tex: String.raw`I = \tfrac12\,I_L\left(\cos^2\frac{90^\circ}{n+1}\right)^{n+1}, \qquad n = 10`,
    symbols: [POL_I, POL_IL, { tex: "n", key: "pol_n" }],
  },
  polaroid_one: {
    tex: String.raw`\frac{I_1}{I_L} = \tfrac12\,(k_1 + k_2) \approx 0.38, \qquad \frac{k_2}{k_1} = \frac{1}{500}`,
    symbols: [POL_I1, POL_IL, POL_K1, POL_K2],
  },
  polaroid_crossed: {
    tex: String.raw`\frac{I}{I_L} = \tfrac12\,(k_1 k_2 + k_2 k_1) = k_1^2\,\varepsilon, \qquad \varepsilon = \frac{k_2}{k_1} = \frac{1}{500}`,
    symbols: [POL_I, POL_IL, POL_K1, POL_K2, { tex: String.raw`\varepsilon`, key: "pol_eps" }],
  },
});
