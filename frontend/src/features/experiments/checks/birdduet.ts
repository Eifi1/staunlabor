import { exhibitChecks } from "../check-types";
import cases from "./birdduet.json";

export const CHECKS = exhibitChecks(cases, {
  magpie: {
    tex: String.raw`\begin{gathered} \Delta f = f_R - f_L \\ f_L = 1538\ \text{Hz} \\ f_R = 1775\ \text{Hz} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta f`, key: "birdduet_Df", unit: "Hz" },
      { tex: "f_R", key: "birdduet_fR", unit: "Hz" },
      { tex: "f_L", key: "birdduet_fL", unit: "Hz" },
    ],
  },
  period: {
    tex: String.raw`\begin{gathered} T_s = \frac{1}{\Delta f} \\ \Delta f = 237\ \text{Hz} \end{gathered}`,
    symbols: [
      { tex: "T_s", key: "birdduet_Ts", unit: "ms" },
      { tex: String.raw`\Delta f`, key: "birdduet_Df", unit: "Hz" },
    ],
  },
  mockingbird: {
    tex: String.raw`\begin{gathered} \Delta f = f_R - f_L \\ f_L = 2145\ \text{Hz} \\ f_R = 2695\ \text{Hz} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta f`, key: "birdduet_Df", unit: "Hz" },
      { tex: "f_R", key: "birdduet_fR", unit: "Hz" },
      { tex: "f_L", key: "birdduet_fL", unit: "Hz" },
    ],
  },
  interval: {
    tex: String.raw`2^{I/12} = \frac{1775}{1538}`,
    symbols: [{ tex: "I", key: "birdduet_I" }],
  },
  relay: {
    tex: String.raw`\begin{gathered} S = \frac{N(3750\ \text{Hz})}{N(2000\ \text{Hz})} \\ 7000\ \text{Hz}\cdot q^{\,N(f)} = f \\ q = 0.9999 \end{gathered}`,
    symbols: [
      { tex: "S", key: "birdduet_S" },
      { tex: "N", key: "birdduet_N" },
      { tex: "f", key: "birdduet_f", unit: "Hz" },
      { tex: "q", key: "birdduet_q" },
    ],
  },
});
