import { exhibitChecks } from "../check-types";
import cases from "./hybrid.json";

export const CHECKS = exhibitChecks(cases, {
  cut: {
    tex: String.raw`G(k_1) = 2^{-(k_1/k_1)^2} = \tfrac{1}{2}`,
    symbols: [
      { tex: "G", key: "hybrid_G" },
      { tex: "k_1", key: "hybrid_k1" },
    ],
  },
  peak: {
    tex: String.raw`\begin{aligned} A(f) &= 2.6\,(0.0192 + 0.114\,f) \\ &\quad \cdot e^{-(0.114\,f)^{1.1}} \end{aligned}`,
    symbols: [
      { tex: "A", key: "hybrid_A" },
      { tex: "f", key: "hybrid_f", unit: "1/°" },
    ],
  },
  angle: {
    tex: String.raw`V = 2\arctan\frac{S}{2D}`,
    symbols: [
      { tex: "V", key: "hybrid_V", unit: "°" },
      { tex: "S", key: "hybrid_S", unit: "m" },
      { tex: "D", key: "hybrid_D", unit: "m" },
    ],
  },
  lines: {
    tex: String.raw`\begin{aligned} f &= \frac{k_2}{2\arctan(S/2D)} \\ A(f) &= 2.6\,(0.0192 + 0.114\,f) \\ &\quad \cdot e^{-(0.114\,f)^{1.1}} \end{aligned}`,
    symbols: [
      { tex: "f", key: "hybrid_f", unit: "1/°" },
      { tex: "k_2", key: "hybrid_k2" },
      { tex: "S", key: "hybrid_S", unit: "m" },
      { tex: "D", key: "hybrid_D", unit: "m" },
      { tex: "A", key: "hybrid_A" },
    ],
  },
  double: {
    tex: String.raw`\frac{D^*(2S)}{D^*(S)} = \frac{2S}{S} = 2`,
    symbols: [
      { tex: "D^*", key: "hybrid_Ds", unit: "m" },
      { tex: "S", key: "hybrid_S", unit: "m" },
    ],
  },
  points: {
    tex: String.raw`C_2 = \sqrt{\frac{1}{N}\sum_{n=1}^{N} h_n^2}`,
    symbols: [
      { tex: "C_2", key: "hybrid_C2" },
      { tex: "N", key: "hybrid_N" },
      { tex: "h_n", key: "hybrid_h" },
    ],
  },
});
