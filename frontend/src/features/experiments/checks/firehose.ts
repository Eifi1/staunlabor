import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./firehose.json";

const PUSH: CheckSymbol = { tex: "R", key: "firehose_R", unit: "N" };
const PRESSURE: CheckSymbol = { tex: "p", key: "firehose_p", unit: "Pa" };
const JET: CheckSymbol = { tex: "A_2", key: "firehose_A2", unit: "m²" };
const HOSE: CheckSymbol = { tex: "A_1", key: "firehose_A1", unit: "m²" };
const FLOW: CheckSymbol = { tex: "Q", key: "firehose_Q", unit: "m³/s" };
const WATER: CheckSymbol = { tex: String.raw`\rho`, key: "firehose_rho", unit: "kg/m³" };

export const CHECKS = exhibitChecks(cases, {
  push: {
    tex: String.raw`R = \frac{2\,p\,A_2}{1 - (A_2/A_1)^2}`,
    symbols: [PUSH, PRESSURE, JET, HOSE],
  },
  tension: {
    tex: String.raw`T = p\,A_1 + \frac{\rho\,Q^2}{A_1}`,
    symbols: [{ tex: "T", key: "firehose_T", unit: "N" }, PRESSURE, HOSE, WATER, FLOW],
  },
  alone: {
    tex: String.raw`\begin{aligned} R &= \frac{\rho\,Q^2}{A_2} \\ Q &= 0.0125\ \text{m}^3/\text{s} \end{aligned}`,
    symbols: [PUSH, WATER, FLOW, JET],
  },
  flow: {
    tex: String.raw`Q = A_2\,\sqrt{\frac{2\,p}{\rho\,(1 - (A_2/A_1)^2)}}`,
    symbols: [FLOW, JET, PRESSURE, WATER, HOSE],
  },
  wider: {
    tex: String.raw`R' = R\left(\frac{d}{d'}\right)^2`,
    symbols: [
      { tex: "R'", key: "firehose_Rwide", unit: "N" },
      PUSH,
      { tex: "d", key: "firehose_d", unit: "mm" },
      { tex: "d'", key: "firehose_dwide", unit: "mm" },
    ],
  },
  lean: {
    tex: String.raw`x = \frac{R}{n}\cdot\frac{h}{m\,g}`,
    symbols: [
      { tex: "x", key: "firehose_x", unit: "m" },
      PUSH,
      { tex: "n", key: "firehose_n" },
      { tex: "h", key: "firehose_h", unit: "m" },
      { tex: "m", key: "firehose_m", unit: "kg" },
      { tex: "g", key: "firehose_g", unit: "m/s²" },
    ],
  },
});
