import { exhibitChecks } from "../check-types";
import cases from "./glassfibre.json";

const alpha = { tex: String.raw`\alpha`, key: "glassfibre_alpha", unit: "dB/km" };
const N0 = { tex: "N_0", key: "glassfibre_N0" };
const loss = {
  tex: String.raw`\alpha = \frac{A}{\lambda^4} + B + C\,e^{-D/\lambda}`,
  symbols: [
    alpha,
    { tex: String.raw`\lambda`, key: "glassfibre_lambda", unit: "µm" },
    { tex: "A", key: "glassfibre_A", unit: "dB·µm⁴/km" },
    { tex: "B", key: "glassfibre_B", unit: "dB/km" },
    { tex: "C", key: "glassfibre_C", unit: "dB/km" },
    { tex: "D", key: "glassfibre_D", unit: "µm" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  kilometre: {
    tex: String.raw`q = 10^{-\alpha\,\cdot\,1\,\text{km}/10}`,
    symbols: [{ tex: "q", key: "glassfibre_q" }, alpha],
  },
  window: loss,
  infrared: loss,
  delay: {
    tex: String.raw`t = \frac{n\,L}{c}`,
    symbols: [
      { tex: "t", key: "glassfibre_t", unit: "s" },
      { tex: "n", key: "glassfibre_n" },
      { tex: "L", key: "glassfibre_L", unit: "km" },
      { tex: "c", key: "glassfibre_ckm", unit: "km/s" },
    ],
  },
  photon: {
    tex: String.raw`L_1 = \frac{10}{\alpha}\,\lg N_0`,
    symbols: [{ tex: "L_1", key: "glassfibre_L1", unit: "km" }, alpha, N0],
  },
  clear: {
    tex: String.raw`\begin{aligned} G &= 10^{\alpha \ell/10} \\ S &= \frac{N_0}{m\,(G - 1)} \end{aligned}`,
    symbols: [
      { tex: "G", key: "glassfibre_G" },
      alpha,
      { tex: String.raw`\ell`, key: "glassfibre_ell", unit: "km" },
      { tex: "S", key: "glassfibre_S" },
      N0,
      { tex: "m", key: "glassfibre_m" },
    ],
  },
});
