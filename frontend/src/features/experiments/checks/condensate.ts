import { exhibitChecks } from "../check-types";
import cases from "./condensate.json";

export const CHECKS = exhibitChecks(cases, {
  onset: {
    tex: String.raw`\begin{aligned} T_0 &= 0.94\cdot 9\ \text{nK}\cdot N^{1/3} \\ N &= 40\,000 \end{aligned}`,
    symbols: [
      { tex: "T_0", key: "condensate_T0", unit: "nK" },
      { tex: "N", key: "condensate_N" },
    ],
  },
  many: {
    tex: String.raw`\begin{aligned} \frac{N_0}{N} &= 1 - \left(\frac{T}{T_0}\right)^{3} \\ \frac{T}{T_0} &= 0.5 \end{aligned}`,
    symbols: [
      { tex: "N_0", key: "condensate_N0" },
      { tex: "N", key: "condensate_N" },
      { tex: "T", key: "condensate_T", unit: "nK" },
      { tex: "T_0", key: "condensate_T0", unit: "nK" },
    ],
  },
  few: {
    tex: String.raw`\begin{aligned} \frac{N_0}{N} &= 1 - t^3 - \frac{3\,\zeta(2)}{2\,\zeta(3)^{2/3}}\,\frac{t^2}{N^{1/3}} \\ t &= \frac{T}{T_0} = 0.5, \quad N = 1000 \end{aligned}`,
    symbols: [
      { tex: "N_0", key: "condensate_N0" },
      { tex: "N", key: "condensate_N" },
      { tex: "t", key: "condensate_t" },
      { tex: "T_0", key: "condensate_T0", unit: "nK" },
      { tex: String.raw`\zeta(2)`, key: "condensate_zeta2" },
      { tex: String.raw`\zeta(3)`, key: "condensate_zeta3" },
    ],
  },
  ordinary: {
    tex: String.raw`N_0 = N\left(\sum_{j \ge 0} e^{-j\,hf/kT}\right)^{-3}`,
    symbols: [
      { tex: "N_0", key: "condensate_N0" },
      { tex: "N", key: "condensate_N" },
      { tex: "j", key: "condensate_j" },
      { tex: "h", key: "condensate_h", unit: "J s" },
      { tex: "f", key: "condensate_f", unit: "Hz" },
      { tex: "k", key: "condensate_k", unit: "J/K" },
      { tex: "T", key: "condensate_T", unit: "K" },
    ],
  },
  wave: {
    tex: String.raw`\lambda = \frac{h}{\sqrt{2\pi m k T}}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "condensate_lambda", unit: "m" },
      { tex: "h", key: "condensate_h", unit: "J s" },
      { tex: "m", key: "condensate_m", unit: "kg" },
      { tex: "k", key: "condensate_k", unit: "J/K" },
      { tex: "T", key: "condensate_T", unit: "K" },
    ],
  },
});
