import { exhibitChecks } from "../check-types";
import cases from "./souprace.json";

export const CHECKS = exhibitChecks(cases, {
  ball: {
    tex: String.raw`\begin{aligned} a &= \frac{g\sin\alpha}{1 + I/(m r^2)} \\ \frac{I}{m r^2} &= \frac25 \\ v &= \sqrt{2\,a\,L} \\ L &= 2\ \text{m}, \quad \alpha = 10^\circ \end{aligned}`,
    symbols: [
      { tex: "v", key: "souprace_v", unit: "m/s" },
      { tex: "a", key: "souprace_a", unit: "m/s²" },
      { tex: "g", key: "souprace_g", unit: "m/s²" },
      { tex: String.raw`\alpha`, key: "souprace_alpha", unit: "°" },
      { tex: "I", key: "souprace_I", unit: "kg·m²" },
      { tex: "m", key: "souprace_m", unit: "kg" },
      { tex: "r", key: "souprace_r", unit: "m" },
      { tex: "L", key: "souprace_L", unit: "m" },
    ],
  },
  ring: {
    tex: String.raw`\begin{aligned} v &= \sqrt{g\,h} \\ h &= 2\ \text{m}\cdot\sin 10^\circ \end{aligned}`,
    symbols: [
      { tex: "v", key: "souprace_v", unit: "m/s" },
      { tex: "g", key: "souprace_g", unit: "m/s²" },
      { tex: "h", key: "souprace_h", unit: "m" },
    ],
  },
  broth: {
    tex: String.raw`\frac{v}{\sqrt{g h}} = \sqrt{\frac{4 m_e + 2 m_s + 2 m_f}{3 m_e + 2 m_s + m_f}}`,
    symbols: [
      { tex: "v", key: "souprace_v", unit: "m/s" },
      { tex: "g", key: "souprace_g", unit: "m/s²" },
      { tex: "h", key: "souprace_h", unit: "m" },
      { tex: "m_e", key: "souprace_me", unit: "g" },
      { tex: "m_s", key: "souprace_ms", unit: "g" },
      { tex: "m_f", key: "souprace_mf", unit: "g" },
    ],
  },
  tomato: {
    tex: String.raw`\frac{v}{\sqrt{g h}} = \sqrt{\frac{4 m_e + 2 m_s + 2 m_f}{3 m_e + 2 m_s + \tfrac32 m_f}}`,
    symbols: [
      { tex: "v", key: "souprace_v", unit: "m/s" },
      { tex: "g", key: "souprace_g", unit: "m/s²" },
      { tex: "h", key: "souprace_h", unit: "m" },
      { tex: "m_e", key: "souprace_me", unit: "g" },
      { tex: "m_s", key: "souprace_ms", unit: "g" },
      { tex: "m_f", key: "souprace_mf", unit: "g" },
    ],
  },
  settled: {
    tex: String.raw`\begin{aligned} \frac{a}{g\sin\alpha} &= \frac{2 + 2\pi_m}{3 + 4\pi_m} \\ \pi_m &= \frac{51\ \text{g}}{296\ \text{g}} \end{aligned}`,
    symbols: [
      { tex: "a", key: "souprace_a", unit: "m/s²" },
      { tex: "g", key: "souprace_g", unit: "m/s²" },
      { tex: String.raw`\alpha`, key: "souprace_alpha", unit: "°" },
      { tex: String.raw`\pi_m`, key: "souprace_pim" },
    ],
  },
  oil: {
    tex: String.raw`\begin{gathered} \frac{M\,g\sin\alpha}{s^3\,\hat x(s)} = M + S \\ {} + 4 m_f \sum_n \frac{1}{\lambda_n^2 + s R^2/\nu} \\ x(t) = 2\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "x", key: "souprace_x", unit: "m" },
      { tex: "t", key: "souprace_t", unit: "s" },
      { tex: "s", key: "souprace_s", unit: "1/s" },
      { tex: "M", key: "souprace_M", unit: "kg" },
      { tex: "S", key: "souprace_S", unit: "kg" },
      { tex: "m_f", key: "souprace_mf", unit: "kg" },
      { tex: String.raw`\lambda_n`, key: "souprace_lambda" },
      { tex: "R", key: "souprace_R", unit: "m" },
      { tex: String.raw`\nu`, key: "souprace_nu", unit: "m²/s" },
    ],
  },
});
