import { exhibitChecks } from "../check-types";
import cases from "./papersize.json";

const n = { tex: "n", key: "papersize_n" };
const v = { tex: "v", key: "papersize_v" };
const f = { tex: "f", key: "papersize_f" };

export const CHECKS = exhibitChecks(cases, {
  a4: {
    tex: String.raw`b_n = 2^{\frac{1}{4} - \frac{n}{2}}`,
    symbols: [{ tex: "b_n", key: "papersize_b", unit: "m" }, n],
  },
  a5: {
    tex: String.raw`a_5 = \left\lfloor \frac{b_4}{2} \right\rfloor`,
    symbols: [
      { tex: "a_5", key: "papersize_a5", unit: "mm" },
      { tex: "b_4", key: "papersize_b4", unit: "mm" },
      { tex: String.raw`\lfloor\,\rfloor`, key: "papersize_floor" },
    ],
  },
  area: {
    tex: String.raw`F_n = \frac{F_0}{2^n}`,
    symbols: [{ tex: "F_n", key: "papersize_F", unit: "m²" }, { tex: "F_0", key: "papersize_F0", unit: "m²" }, n],
  },
  tabloid: { tex: String.raw`v' = \frac{2}{v}`, symbols: [v, { tex: "v'", key: "papersize_vnew" }] },
  copier: { tex: String.raw`f = \frac{1}{v}`, symbols: [f, v] },
  blank: {
    tex: String.raw`\ell = 1 - 2f^2`,
    symbols: [{ tex: String.raw`\ell`, key: "papersize_blank" }, f],
  },
});
