import { exhibitChecks } from "../check-types";
import cases from "./pianoanswers.json";

export const CHECKS = exhibitChecks(cases, {
  shared: {
    tex: String.raw`\begin{gathered} f_s = m\,f \\ m = 3, \quad f = 440\ \text{Hz} \end{gathered}`,
    symbols: [
      { tex: "f_s", key: "pianoanswers_fs", unit: "Hz" },
      { tex: "m", key: "pianoanswers_m" },
      { tex: "f", key: "pianoanswers_f", unit: "Hz" },
    ],
  },
  undertone: {
    tex: String.raw`\begin{gathered} m = \frac{f_{\text{C4}}}{f} \\ f = 87.3\ \text{Hz}, \quad f_{\text{C4}} = 261.6\ \text{Hz} \end{gathered}`,
    symbols: [
      { tex: "m", key: "pianoanswers_m" },
      { tex: "f", key: "pianoanswers_f", unit: "Hz" },
      { tex: String.raw`f_{\text{C4}}`, key: "pianoanswers_fC", unit: "Hz" },
    ],
  },
  window: {
    tex: String.raw`\begin{gathered} T = \frac{2N}{f} \\ N = 38, \quad f = 110\ \text{Hz} \end{gathered}`,
    symbols: [
      { tex: "T", key: "pianoanswers_T", unit: "s" },
      { tex: "N", key: "pianoanswers_N" },
      { tex: "f", key: "pianoanswers_f", unit: "Hz" },
    ],
  },
  third: {
    tex: String.raw`\Delta = 1200\,\log_2\frac{2^{4/12}}{5/4}`,
    symbols: [{ tex: String.raw`\Delta`, key: "pianoanswers_Delta", unit: "ct" }],
  },
  trips: {
    tex: String.raw`\begin{gathered} L = 20\,\lg\frac{P(220\ \text{Hz})}{P(f)} \\ P(s) = \left|\sum_{j=0}^{S s - 1} q^{\,j}\,e^{-2\pi i\,j f/s}\right| \\ q = 10^{-1/(T s)} \end{gathered}`,
    symbols: [
      { tex: "L", key: "pianoanswers_L", unit: "dB" },
      { tex: "P", key: "pianoanswers_P" },
      { tex: "s", key: "pianoanswers_s", unit: "Hz" },
      { tex: "f", key: "pianoanswers_f", unit: "Hz" },
      { tex: "j", key: "pianoanswers_j" },
      { tex: "S", key: "pianoanswers_S", unit: "s" },
      { tex: "q", key: "pianoanswers_q" },
      { tex: "T", key: "pianoanswers_T", unit: "s" },
    ],
  },
});
