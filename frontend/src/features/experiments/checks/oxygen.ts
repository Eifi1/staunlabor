import { exhibitChecks } from "../check-types";
import cases from "./oxygen.json";

export const CHECKS = exhibitChecks(cases, {
  venous: {
    tex: String.raw`S = \frac{p^3 + 150\,p}{p^3 + 150\,p + 23\,400}, \qquad p = 40`,
    symbols: [
      { tex: "S", key: "oxygen_S", unit: "%" },
      { tex: "p", key: "oxygen_p", unit: "mmHg" },
    ],
  },
  muscle: {
    tex: String.raw`S = \frac{p^3 + 150\,p}{p^3 + 150\,p + 23\,400}, \qquad p = 20`,
    symbols: [
      { tex: "S", key: "oxygen_S", unit: "%" },
      { tex: "p", key: "oxygen_p", unit: "mmHg" },
    ],
  },
  given: {
    tex: String.raw`\Delta C = 1.34 \cdot 150 \cdot \bigl(S(p_L) - S(p_G)\bigr)`,
    symbols: [
      { tex: String.raw`\Delta C`, key: "oxygen_dC", unit: "ml/l" },
      { tex: "S(p)", key: "oxygen_S" },
      { tex: "p_L", key: "oxygen_pL", unit: "mmHg" },
      { tex: "p_G", key: "oxygen_pG", unit: "mmHg" },
    ],
  },
  summit: {
    tex: String.raw`p_L = 0.21\,(p_0 - 47) - p_{\mathrm{CO_2}}\left(0.21 + \frac{0.79}{R}\right)`,
    symbols: [
      { tex: "p_L", key: "oxygen_pL", unit: "mmHg" },
      { tex: "p_0", key: "oxygen_p0", unit: "mmHg" },
      { tex: String.raw`p_{\mathrm{CO_2}}`, key: "oxygen_pCO2", unit: "mmHg" },
      { tex: "R", key: "oxygen_R" },
    ],
  },
  acid: {
    tex: String.raw`p_{50}' = p_{50} \cdot 10^{\,0.48\,(7.4 - \mathrm{pH})}`,
    symbols: [
      { tex: "p_{50}'", key: "oxygen_p50s", unit: "mmHg" },
      { tex: "p_{50}", key: "oxygen_p50", unit: "mmHg" },
      { tex: String.raw`\mathrm{pH}`, key: "oxygen_pH" },
    ],
  },
  best: {
    tex: String.raw`\Delta C_{\max} = 1.34 \cdot 150 \cdot \tanh\left(\frac{n}{4}\,\ln\frac{p_L}{p_G}\right), \qquad p_{50} = \sqrt{p_L\,p_G}`,
    symbols: [
      { tex: String.raw`\Delta C_{\max}`, key: "oxygen_dCmax", unit: "ml/l" },
      { tex: "n", key: "oxygen_n" },
      { tex: "p_L", key: "oxygen_pL", unit: "mmHg" },
      { tex: "p_G", key: "oxygen_pG", unit: "mmHg" },
      { tex: "p_{50}", key: "oxygen_p50", unit: "mmHg" },
    ],
  },
});
