import { exhibitChecks } from "../check-types";
import cases from "./longrail.json";

const RISE = { tex: String.raw`\Delta T`, key: "longrail_dT", unit: "K" };
const STEEL = [
  { tex: "E", key: "longrail_E", unit: "Pa" },
  { tex: "A", key: "longrail_A", unit: "m²" },
  { tex: String.raw`\alpha`, key: "longrail_alpha", unit: "1/K" },
];
const LEAST = {
  tex: String.raw`\Delta T_{\min} = \min_{\ell} \frac{P(\ell) + D(\ell)}{E\,A\,\alpha}`,
  symbols: [
    { tex: String.raw`\Delta T_{\min}`, key: "longrail_least", unit: "K" },
    { tex: String.raw`\ell`, key: "longrail_half", unit: "m" },
    { tex: "P", key: "longrail_P", unit: "N" },
    { tex: "D", key: "longrail_D", unit: "N" },
    ...STEEL,
  ],
};

export const CHECKS = exhibitChecks(cases, {
  growth: {
    tex: String.raw`\Delta L = \alpha\,L\,\Delta T`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "longrail_dL", unit: "m" },
      { tex: String.raw`\alpha`, key: "longrail_alpha", unit: "1/K" },
      { tex: "L", key: "longrail_L", unit: "m" },
      RISE,
    ],
  },
  force: {
    tex: String.raw`N = E\,A\,\alpha\,\Delta T`,
    symbols: [{ tex: "N", key: "longrail_N", unit: "N" }, ...STEEL, RISE],
  },
  ends: {
    tex: String.raw`b = \frac{N}{r}`,
    symbols: [
      { tex: "b", key: "longrail_b", unit: "m" },
      { tex: "N", key: "longrail_N", unit: "N" },
      { tex: "r", key: "longrail_r", unit: "N/m" },
    ],
  },
  settled: LEAST,
  tamped: LEAST,
  bow: {
    tex: String.raw`v = 0.00553\,\frac{p\,\ell^4}{E\,I}`,
    symbols: [
      { tex: "v", key: "longrail_v", unit: "m" },
      { tex: "p", key: "longrail_p", unit: "N/m" },
      { tex: String.raw`\ell`, key: "longrail_half", unit: "m" },
      { tex: "E", key: "longrail_E", unit: "Pa" },
      { tex: "I", key: "longrail_I", unit: "m⁴" },
    ],
  },
});
