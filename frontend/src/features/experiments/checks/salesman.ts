import { exhibitChecks } from "../check-types";
import cases from "./salesman.json";

export const CHECKS = exhibitChecks(cases, {
  burma: {
    tex: String.raw`L = \sum_{k=1}^{14} d_k, \qquad d_k = \left\lfloor R\,\alpha_k + 1 \right\rfloor`,
    symbols: [
      { tex: "L", key: "salesman_L", unit: "km" },
      { tex: "d_k", key: "salesman_dk", unit: "km" },
      { tex: "R", key: "salesman_R" },
      { tex: String.raw`\alpha_k`, key: "salesman_alpha", unit: "rad" },
    ],
  },
  tours: {
    tex: String.raw`Z = \frac{(n - 1)!}{2} = \frac{9!}{2} = 181\,440`,
    symbols: [
      { tex: "Z", key: "salesman_Z" },
      { tex: "n", key: "salesman_n" },
    ],
  },
  nearest: {
    tex: String.raw`q = \frac{\overline{L}}{L_\mathrm{HK}} - 1, \qquad \frac{L_\mathrm{HK}}{\sqrt{n A}} = 0.70805 + \frac{0.52229}{\sqrt{n}} + \frac{1.31572}{n} - \frac{3.07474}{n\sqrt{n}}`,
    symbols: [
      { tex: "q", key: "salesman_q", unit: "%" },
      { tex: String.raw`\overline{L}`, key: "salesman_Lbar", unit: "km" },
      { tex: String.raw`L_\mathrm{HK}`, key: "salesman_LHK", unit: "km" },
      { tex: "n", key: "salesman_n" },
      { tex: "A", key: "salesman_A", unit: "km²" },
    ],
  },
  steps: {
    tex: String.raw`S = (n - 1)(n - 2) \cdot 2^{\,n-3} = 11 \cdot 10 \cdot 2^9`,
    symbols: [
      { tex: "S", key: "salesman_S" },
      { tex: "n", key: "salesman_n" },
    ],
  },
  mean: {
    tex: String.raw`\overline{L} = \frac{2}{n - 1} \sum_{i < j} d_{ij}`,
    symbols: [
      { tex: String.raw`\overline{L}`, key: "salesman_mean", unit: "km" },
      { tex: "n", key: "salesman_n" },
      { tex: "d_{ij}", key: "salesman_dij", unit: "km" },
    ],
  },
  ring: {
    tex: String.raw`L = 2 n r \sin\frac{\pi}{n}`,
    symbols: [
      { tex: "L", key: "salesman_L", unit: "km" },
      { tex: "n", key: "salesman_n" },
      { tex: "r", key: "salesman_r", unit: "km" },
    ],
  },
});
