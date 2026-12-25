import { exhibitChecks } from "../check-types";
import cases from "./laser.json";

export const CHECKS = exhibitChecks(cases, {
  mirror: {
    tex: String.raw`N^* = \frac{\ln(1/R)}{2q} = \frac{\ln 2}{2 \cdot 0.01}`,
    symbols: [
      { tex: "N^*", key: "laser_Nth" },
      { tex: "R", key: "laser_R" },
      { tex: "q", key: "laser_q" },
    ],
  },
  balance: {
    tex: String.raw`\begin{gathered} \frac{k\,n}{b\,(n + 1)} = \frac{p\,M}{1 + p + b\,n} \\ k = 3\,\ln(1/R) \end{gathered}`,
    symbols: [
      { tex: "n", key: "laser_n" },
      { tex: "k", key: "laser_k" },
      { tex: "b", key: "laser_b" },
      { tex: "p", key: "laser_p" },
      { tex: "M", key: "laser_M" },
      { tex: "R", key: "laser_R" },
    ],
  },
  clamped: {
    tex: String.raw`N \approx N^* = \frac{\ln(1/0.8)}{2 \cdot 0.01}`,
    symbols: [
      { tex: "N", key: "laser_N" },
      { tex: "N^*", key: "laser_Nth" },
    ],
  },
  dice: {
    tex: String.raw`B = k\,n = 3\,\ln 2 \cdot n`,
    symbols: [
      { tex: "B", key: "laser_B" },
      { tex: "k", key: "laser_k" },
      { tex: "n", key: "laser_n" },
    ],
  },
  lamp: {
    tex: String.raw`n = \frac{1}{e^{h c/(\lambda k_\mathrm{B} T)} - 1}`,
    symbols: [
      { tex: "n", key: "laser_n_mode" },
      { tex: "h", key: "laser_h", unit: "J·s" },
      { tex: "c", key: "laser_c", unit: "m/s" },
      { tex: String.raw`\lambda`, key: "laser_lambda", unit: "m" },
      { tex: String.raw`k_\mathrm{B}`, key: "laser_kB", unit: "J/K" },
      { tex: "T", key: "laser_T", unit: "K" },
    ],
  },
  tube: {
    tex: String.raw`n = \frac{P\,\lambda}{h\,c} \cdot \frac{2L}{c\,(1 - R)}`,
    symbols: [
      { tex: "n", key: "laser_n" },
      { tex: "P", key: "laser_P", unit: "W" },
      { tex: String.raw`\lambda`, key: "laser_lambda", unit: "m" },
      { tex: "h", key: "laser_h", unit: "J·s" },
      { tex: "c", key: "laser_c", unit: "m/s" },
      { tex: "L", key: "laser_L", unit: "m" },
      { tex: "R", key: "laser_R" },
    ],
  },
});
