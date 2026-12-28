import { exhibitChecks } from "../check-types";
import cases from "./pairmaking.json";

const E = { tex: "E", key: "pairmaking_E", unit: "MeV" };
const MC2 = { tex: "m c^2", key: "pairmaking_mc2", unit: "MeV" };

export const CHECKS = exhibitChecks(cases, {
  wave: {
    tex: String.raw`\lambda = \frac{h\,c}{E}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "pairmaking_lambda", unit: "pm" },
      { tex: "h", key: "pairmaking_h", unit: "MeV·s" },
      { tex: "c", key: "pairmaking_c", unit: "pm/s" },
      E,
    ],
  },
  mean: {
    tex: String.raw`\overline{T} = \frac{E - 2\,m c^2}{2}`,
    symbols: [{ tex: String.raw`\overline{T}`, key: "pairmaking_mean", unit: "MeV" }, E, MC2],
  },
  photo: {
    tex: String.raw`\begin{gathered} p\,c = \sqrt{T\,(T + 2\,m c^2)} \\ r = \frac{p}{0.3\,B} \end{gathered}`,
    symbols: [
      { tex: "p", key: "pairmaking_p", unit: "GeV/c" },
      { tex: "c", key: "pairmaking_c", unit: "m/s" },
      { tex: "T", key: "pairmaking_T", unit: "GeV" },
      { ...MC2, unit: "GeV" },
      { tex: "r", key: "pairmaking_r", unit: "m" },
      { tex: "B", key: "pairmaking_B", unit: "T" },
    ],
  },
  table: {
    tex: String.raw`N = 1000\,\frac{\kappa}{\mu}\left(1 - e^{-\mu\,\rho\,d}\right)`,
    symbols: [
      { tex: "N", key: "pairmaking_N" },
      { tex: String.raw`\kappa`, key: "pairmaking_kappa", unit: "cm²/g" },
      { tex: String.raw`\mu`, key: "pairmaking_mu", unit: "cm²/g" },
      { tex: String.raw`\rho`, key: "pairmaking_rho", unit: "g/cm³" },
      { tex: "d", key: "pairmaking_d", unit: "cm" },
    ],
  },
  theory: {
    tex: String.raw`\begin{gathered} \sigma = \alpha\,r_e^2\,Z^2\,P(k) \\ P(k) = \tfrac{28}{9}\ln 2k - \tfrac{218}{27} + \dots \end{gathered}`,
    symbols: [
      { tex: String.raw`\sigma`, key: "pairmaking_sigma", unit: "barn" },
      { tex: String.raw`\alpha`, key: "pairmaking_alpha" },
      { tex: "r_e", key: "pairmaking_re", unit: "√barn" },
      { tex: "Z", key: "pairmaking_Z" },
      { tex: "P(k)", key: "pairmaking_P" },
      { tex: "k", key: "pairmaking_k" },
    ],
  },
  push: {
    tex: String.raw`p_K\,c = E - \sqrt{E^2 - (2\,m c^2)^2}`,
    symbols: [
      { tex: "p_K", key: "pairmaking_pK", unit: "MeV/c" },
      { tex: "c", key: "pairmaking_c", unit: "m/s" },
      E,
      MC2,
    ],
  },
});
