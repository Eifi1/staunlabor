import { exhibitChecks } from "../check-types";
import cases from "./curvedtrack.json";

const P = { tex: "p", key: "curvedtrack_p", unit: "GeV/c" };
const B = { tex: "B", key: "curvedtrack_B", unit: "T" };
const R = { tex: "r", key: "curvedtrack_r", unit: "m" };
const RANGE = { tex: "R", key: "curvedtrack_R", unit: "g/cm²" };
const RHO = { tex: String.raw`\rho`, key: "curvedtrack_rho", unit: "g/cm³" };
const X = { tex: "x", key: "curvedtrack_x", unit: "cm" };

const REACH = {
  tex: String.raw`x = \frac{R}{\rho}`,
  symbols: [X, RANGE, RHO],
};

export const CHECKS = exhibitChecks(cases, {
  bend: {
    tex: String.raw`r = \frac{p}{0.3\,B}`,
    symbols: [R, P, B],
  },
  reach: REACH,
  same_bend: REACH,
  lead: {
    tex: String.raw`x = \frac{R(50) - R(35)}{\rho}`,
    symbols: [{ tex: "x", key: "curvedtrack_plate", unit: "cm" }, RANGE, RHO],
  },
  least: {
    tex: String.raw`\Delta E = S\,x`,
    symbols: [
      { tex: String.raw`\Delta E`, key: "curvedtrack_dE", unit: "MeV" },
      { tex: "S", key: "curvedtrack_S", unit: "MeV/cm" },
      { tex: "x", key: "curvedtrack_plate", unit: "cm" },
    ],
  },
  radiated: {
    tex: String.raw`\frac{dE}{dx} = -\frac{E + E_c}{X_0}`,
    symbols: [
      { tex: "E", key: "curvedtrack_E", unit: "MeV" },
      { tex: "E_c", key: "curvedtrack_Ec", unit: "MeV" },
      { tex: "X_0", key: "curvedtrack_X0", unit: "cm" },
      { tex: "x", key: "curvedtrack_plate", unit: "cm" },
    ],
  },
});
