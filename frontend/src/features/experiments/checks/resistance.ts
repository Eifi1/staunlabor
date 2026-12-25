import { exhibitChecks } from "../check-types";
import cases from "./resistance.json";

export const CHECKS = exhibitChecks(cases, {
  rate: {
    tex: String.raw`\mu = -\frac{\ln(29/87)}{2.4\cdot 10^{8}}`,
    symbols: [{ tex: String.raw`\mu`, key: "resistance_mu" }],
  },
  up_to_five: {
    tex: String.raw`P_5 = e^{-m}\left(1 + \sum_{n=1}^{5}\sum_{j=1}^{n} C_{j,n}\,\frac{m^j}{j!}\right)`,
    symbols: [
      { tex: "P_5", key: "resistance_P5" },
      { tex: "m", key: "resistance_m" },
      { tex: "C_{j,n}", key: "resistance_C" },
    ],
  },
  average: {
    tex: String.raw`\bar r = \mu N \ln\frac{N}{N_0}`,
    symbols: [
      { tex: String.raw`\bar r`, key: "resistance_r" },
      { tex: String.raw`\mu`, key: "resistance_mu" },
      { tex: "N", key: "resistance_N" },
      { tex: "N_0", key: "resistance_N0" },
    ],
  },
  variance: {
    tex: String.raw`\sigma^2 = 2\mu N\left(\frac{N}{N_0} - 1\right) - \bar r`,
    symbols: [
      { tex: String.raw`\sigma^2`, key: "resistance_sigma2" },
      { tex: String.raw`\mu`, key: "resistance_mu" },
      { tex: "N", key: "resistance_N" },
      { tex: "N_0", key: "resistance_N0" },
      { tex: String.raw`\bar r`, key: "resistance_r" },
    ],
  },
  median: {
    tex: String.raw`\tilde r = m\,(\ln m + 1.24) = 15\,(\ln 15 + 1.24)`,
    symbols: [
      { tex: String.raw`\tilde r`, key: "resistance_rm" },
      { tex: "m", key: "resistance_m" },
    ],
  },
  above_five: {
    tex: String.raw`B = 5 + 6 + 7 + 5 + 2 + 4 \approx 87\,(1 - P_5)`,
    symbols: [
      { tex: "B", key: "resistance_B" },
      { tex: "P_5", key: "resistance_P5" },
    ],
  },
});
