import { exhibitChecks } from "../check-types";
import cases from "./zip.json";

export const CHECKS = exhibitChecks(cases, {
  blah: {
    tex: String.raw`x_{i+j} = x_{i+j-D},\ 0 \le j < L, \qquad D = 5`,
    symbols: [
      { tex: "x_i", key: "zip_x" },
      { tex: "D", key: "zip_D" },
      { tex: "L", key: "zip_L" },
    ],
  },
  file: {
    tex: String.raw`B = 3 + 7 \cdot 8 + (7 + 1) + (5 + 1) + 7`,
    symbols: [{ tex: "B", key: "zip_B", unit: "bit" }],
  },
  run: {
    tex: String.raw`B = 3 + 8 + (8 + 5) + (7 + 3 + 5) + 7`,
    symbols: [{ tex: "B", key: "zip_B", unit: "bit" }],
  },
  longer: {
    tex: String.raw`B = 3 + 3 \cdot 8 + 7`,
    symbols: [{ tex: "B", key: "zip_B", unit: "bit" }],
  },
  rarity: {
    tex: String.raw`x = \log_{10} \frac{256^{\,n}}{\sum_{j=0}^{n-k} 256^{\,j}}, \qquad n = 25, \quad k = 15`,
    symbols: [
      { tex: "x", key: "zip_p" },
      { tex: "n", key: "zip_n" },
      { tex: "k", key: "zip_k" },
      { tex: "j", key: "zip_j" },
    ],
  },
});
