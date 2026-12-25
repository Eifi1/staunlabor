import { exhibitChecks } from "../check-types";
import cases from "./electroplating.json";

const F = { tex: "F", key: "electroplating_F", unit: "C/mol" };
const M = { tex: "M", key: "electroplating_M", unit: "g/mol" };
const MASS = { tex: "m", key: "electroplating_m", unit: "g" };
const CURRENT = { tex: "I", key: "electroplating_I", unit: "A" };
const TIME = { tex: "t", key: "electroplating_t", unit: "s" };
const LACKS = { tex: "z", key: "electroplating_z" };
const LAYER = { tex: "d", key: "electroplating_d", unit: "µm" };

export const CHECKS = exhibitChecks(cases, {
  ampere: {
    tex: String.raw`\frac{m}{I\,t} = \frac{M}{F} = 1.118\ \mathrm{mg/C}`,
    symbols: [MASS, CURRENT, TIME, M, F],
  },
  textbook: {
    tex: String.raw`\begin{gathered} m = \frac{I\,t}{F}\,M \\[4pt] I = 10.23\ \mathrm{A}, \quad t = 3600\ \mathrm{s} \end{gathered}`,
    symbols: [MASS, CURRENT, TIME, F, M],
  },
  copper: {
    tex: String.raw`\frac{m}{I\,t} = \frac{M}{z\,F}, \quad z = 2`,
    symbols: [MASS, CURRENT, TIME, M, LACKS, F],
  },
  gold: {
    tex: String.raw`\frac{m}{I\,t} = \frac{M}{z\,F}, \quad z = 3`,
    symbols: [MASS, CURRENT, TIME, M, LACKS, F],
  },
  cutlery: {
    tex: String.raw`\begin{gathered} d = \frac{m}{\rho\,A} \\[4pt] m = 3.75\ \mathrm{g}, \quad A = 1\ \mathrm{dm^2} \end{gathered}`,
    symbols: [
      LAYER,
      MASS,
      { tex: String.raw`\rho`, key: "electroplating_rho", unit: "g/cm³" },
      { tex: "A", key: "electroplating_A", unit: "dm²" },
    ],
  },
  disc: {
    tex: String.raw`\frac{d(0)}{\bar d} = \frac{1}{2}`,
    symbols: [
      { tex: "d(0)", key: "electroplating_d0", unit: "µm" },
      { tex: String.raw`\bar d`, key: "electroplating_dmean", unit: "µm" },
    ],
  },
});
