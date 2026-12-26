import { exhibitChecks } from "../check-types";
import cases from "./phonebooks.json";

const ALPHA = { tex: String.raw`\alpha`, key: "phonebooks_alpha" };
const FRICTION = { tex: String.raw`\mu`, key: "phonebooks_mu" };
const THICKNESS = { tex: String.raw`\varepsilon`, key: "phonebooks_eps", unit: "mm" };
const HALF = { tex: "M", key: "phonebooks_M" };
const GAP = { tex: "d", key: "phonebooks_d", unit: "mm" };
const OUTER = { tex: "T^*", key: "phonebooks_Tstar", unit: "N" };
const FORCE = { tex: "F", key: "phonebooks_F", unit: "N" };
const PLACE = { tex: "z", key: "phonebooks_z" };

export const CHECKS = exhibitChecks(cases, {
  number: {
    tex: String.raw`\alpha = \frac{2\,\mu\,\varepsilon\,M^2}{d}`,
    symbols: [ALPHA, FRICTION, THICKNESS, HALF, GAP],
  },
  whole: {
    tex: String.raw`F = 2\,M \int_0^1 T^*\,e^{\alpha(1 - z^2)}\,\mathrm{d}z`,
    symbols: [FORCE, HALF, OUTER, ALPHA, PLACE],
  },
  summed: {
    tex: String.raw`\begin{gathered} F = 2 \sum_{n=1}^{M} T_n \\ T_n - T_{n+1} = 4\,\mu\,\frac{n\,\varepsilon}{d}\,T_n \end{gathered}`,
    symbols: [
      FORCE,
      { tex: "T_n", key: "phonebooks_Tn", unit: "N" },
      { tex: "n", key: "phonebooks_n" },
      HALF,
      FRICTION,
      THICKNESS,
      GAP,
    ],
  },
  thinned: {
    tex: String.raw`F = M\,T^*`,
    symbols: [FORCE, HALF, OUTER],
  },
  middle: {
    tex: String.raw`T_1 \approx T^*\,e^{\alpha}`,
    symbols: [{ tex: "T_1", key: "phonebooks_T1", unit: "N" }, OUTER, ALPHA],
  },
  tears: {
    tex: String.raw`N_R = 2\,\sqrt{\frac{d\,\ln(S/T^*)}{2\,\mu\,\varepsilon}}`,
    symbols: [
      { tex: "N_R", key: "phonebooks_NR" },
      GAP,
      { tex: "S", key: "phonebooks_S", unit: "N" },
      OUTER,
      FRICTION,
      THICKNESS,
    ],
  },
});
