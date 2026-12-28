import { exhibitChecks } from "../check-types";
import cases from "./bloodtype.json";

const HALF = String.raw`\tfrac12`;
const P = { tex: "p", key: "bloodtype_p" };
const Q = { tex: "q", key: "bloodtype_q" };
const R = { tex: "r", key: "bloodtype_r" };
const S0 = { tex: "S_0", key: "bloodtype_S0" };
const SA = { tex: "S_A", key: "bloodtype_SA" };
const SB = { tex: "S_B", key: "bloodtype_SB" };
const SAB = { tex: "S_{AB}", key: "bloodtype_SAB" };

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`P_0 = ${HALF}\cdot${HALF}`,
    symbols: [{ tex: "P_0", key: "bloodtype_P0" }],
  },
  neither: {
    tex: String.raw`P_A + P_B = ${HALF} + ${HALF}`,
    symbols: [
      { tex: "P_A", key: "bloodtype_PA" },
      { tex: "P_B", key: "bloodtype_PB" },
    ],
  },
  ab: { tex: "S_{AB} = 2pq", symbols: [SAB, P, Q] },
  cells: { tex: "D = S_A + S_0", symbols: [{ tex: "D", key: "bloodtype_DA" }, SA, S0] },
  plasma: { tex: "D = S_B + S_{AB}", symbols: [{ tex: "D", key: "bloodtype_DB" }, SB, SAB] },
  unknown: {
    tex: String.raw`P = \frac{r}{p + 2r}\cdot\frac{r}{q + 2r}`,
    symbols: [{ tex: "P", key: "bloodtype_P" }, P, Q, R],
  },
});
