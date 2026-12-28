import { exhibitChecks } from "../check-types";
import cases from "./magicnuclei.json";

const COST = { tex: "S_N", key: "magicnuclei_S", unit: "MeV" };
const STEP = { tex: String.raw`\hbar\omega`, key: "magicnuclei_hw", unit: "MeV" };
const LAST = [
  COST,
  { tex: "M", key: "magicnuclei_M", unit: "MeV/c²" },
  { tex: "m_n", key: "magicnuclei_mn", unit: "MeV/c²" },
];

export const CHECKS = exhibitChecks(cases, {
  oscillator: {
    tex: String.raw`\begin{gathered} n = \frac{(k+1)(k+2)(k+3)}{3} \\ k = 4 \end{gathered}`,
    symbols: [
      { tex: "n", key: "magicnuclei_n" },
      { tex: "k", key: "magicnuclei_k" },
    ],
  },
  magic: {
    tex: String.raw`\begin{gathered} n = 2,\ 8,\ 20,\ 28, \\ 50,\ 82,\ 126 \end{gathered}`,
    symbols: [{ tex: "n", key: "magicnuclei_n" }],
  },
  twentyeight: {
    tex: String.raw`\begin{gathered} \Delta = 2\kappa\left(\tfrac32 - \tfrac12\right) + \mu\kappa\,(12 - 2) \\ \kappa = 0.06, \quad \mu = 0.4 \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "magicnuclei_gap", unit: "ħω" },
      { tex: String.raw`\kappa`, key: "magicnuclei_kappa" },
      { tex: String.raw`\mu`, key: "magicnuclei_mu" },
    ],
  },
  tin: {
    tex: String.raw`\begin{aligned} S_{82} = \big(&M(^{131}\text{Sn}) + m_n \\ &- M(^{132}\text{Sn})\big)\,c^2 \end{aligned}`,
    symbols: LAST,
  },
  lead: {
    tex: String.raw`\begin{aligned} S_{127} = \big(&M(^{208}\text{Pb}) + m_n \\ &- M(^{209}\text{Pb})\big)\,c^2 \end{aligned}`,
    symbols: LAST,
  },
  gap: {
    tex: String.raw`\begin{gathered} S_{82} - S_{83} \approx \Delta\cdot\hbar\omega \\ \hbar\omega = 42\ \text{MeV}\cdot 132^{-1/3} \end{gathered}`,
    symbols: [COST, { tex: String.raw`\Delta`, key: "magicnuclei_gap", unit: "ħω" }, STEP],
  },
});
