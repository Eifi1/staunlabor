import { exhibitChecks } from "../check-types";
import cases from "./fluorescence.json";

export const CHECKS = exhibitChecks(cases, {
  black_light: {
    tex: String.raw`E = \frac{h\,c}{\lambda}`,
    symbols: [
      { tex: "E", key: "fluorescence_E", unit: "J" },
      { tex: "h", key: "fluorescence_h", unit: "J·s" },
      { tex: "c", key: "fluorescence_c", unit: "m/s" },
      { tex: String.raw`\lambda`, key: "fluorescence_lambda", unit: "m" },
    ],
  },
  tonic_blue: {
    tex: String.raw`e(\lambda_{\max}) = \max_\lambda e(\lambda)`,
    symbols: [
      { tex: String.raw`\lambda_{\max}`, key: "fluorescence_top", unit: "nm" },
      { tex: String.raw`e(\lambda)`, key: "fluorescence_e" },
    ],
  },
  shirt_blue: {
    tex: String.raw`e(\lambda_{\max}) = \max_\lambda e(\lambda)`,
    symbols: [
      { tex: String.raw`\lambda_{\max}`, key: "fluorescence_top", unit: "nm" },
      { tex: String.raw`e(\lambda)`, key: "fluorescence_e" },
    ],
  },
  pink_quantum: {
    tex: String.raw`\bar{E} = \frac{\sum_k N_k\,h c/\lambda_k}{\sum_k N_k}`,
    symbols: [
      { tex: String.raw`\bar{E}`, key: "fluorescence_Ebar", unit: "J" },
      { tex: "N_k", key: "fluorescence_Nk" },
      { tex: String.raw`\lambda_k`, key: "fluorescence_lambdak", unit: "m" },
      { tex: "h", key: "fluorescence_h", unit: "J·s" },
      { tex: "c", key: "fluorescence_c", unit: "m/s" },
    ],
  },
  yellow_best: {
    tex: String.raw`n = \Phi\left(1 - 10^{-A}\right)`,
    symbols: [
      { tex: "n", key: "fluorescence_n" },
      { tex: String.raw`\Phi`, key: "fluorescence_Phi" },
      { tex: "A", key: "fluorescence_A" },
    ],
  },
  cotton: {
    tex: String.raw`F(\lambda_F) = \max_\lambda F(\lambda)`,
    symbols: [
      { tex: String.raw`\lambda_F`, key: "fluorescence_topF", unit: "nm" },
      { tex: "F", key: "fluorescence_F" },
      { tex: String.raw`\lambda`, key: "fluorescence_lambda", unit: "nm" },
    ],
  },
});
