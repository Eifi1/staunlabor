import { exhibitChecks } from "../check-types";
import cases from "./vulcanise.json";

const P = { tex: "P", key: "vulcanise_P" };
const b = { tex: "b", key: "vulcanise_b" };
const M = { tex: "M", key: "vulcanise_M", unit: "kg/mol" };

export const CHECKS = exhibitChecks(cases, {
  start: { tex: String.raw`P \approx 4b - 2`, symbols: [P, b] },
  one_each: { tex: String.raw`P = 1 - e^{-2bP}`, symbols: [P, b] },
  sections: {
    tex: String.raw`Z = 2\,\xi \approx 2b - 2`,
    symbols: [{ tex: "Z", key: "vulcanise_Z" }, { tex: String.raw`\xi`, key: "vulcanise_xi" }, b],
  },
  between: {
    tex: String.raw`m = \frac{1000\,M}{2b}`,
    symbols: [{ tex: "m", key: "vulcanise_m", unit: "g/mol" }, M, b],
  },
  stiffness: {
    tex: String.raw`G = 2\,\xi\,\frac{\rho R T}{M}`,
    symbols: [
      { tex: "G", key: "vulcanise_G", unit: "Pa" },
      { tex: String.raw`\xi`, key: "vulcanise_xi" },
      { tex: String.raw`\rho`, key: "vulcanise_rho", unit: "kg/m³" },
      { tex: "R", key: "vulcanise_R", unit: "J/(mol·K)" },
      { tex: "T", key: "vulcanise_T", unit: "K" },
      M,
    ],
  },
  limit: {
    tex: String.raw`\lambda_\text{max} = \frac{L}{a\sqrt{k}}`,
    symbols: [
      { tex: String.raw`\lambda_\text{max}`, key: "vulcanise_limit" },
      { tex: "L", key: "vulcanise_L", unit: "nm" },
      { tex: "a", key: "vulcanise_a", unit: "nm" },
      { tex: "k", key: "vulcanise_k" },
    ],
  },
});
