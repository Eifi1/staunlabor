import { exhibitChecks } from "../check-types";
import cases from "./flytrap.json";

const SIGNAL = { tex: "Q_s", key: "flytrap_Qs", unit: "µC" };
const CRITICAL = { tex: "Q_c", key: "flytrap_Qc", unit: "µC" };
const FADES = { tex: String.raw`\tau`, key: "flytrap_tau", unit: "s" };
const ALPHA = { tex: String.raw`\alpha`, key: "flytrap_alpha" };

export const CHECKS = exhibitChecks(cases, {
  window: {
    tex: String.raw`\begin{gathered} T_2 = \tau\,\ln\frac{Q_s}{Q_c - Q_s} \\[4pt] 15\ \text{s} \le T_2 \le 20\ \text{s} \end{gathered}`,
    symbols: [{ tex: "T_2", key: "flytrap_T2", unit: "s" }, FADES, SIGNAL, CRITICAL],
  },
  three: {
    tex: String.raw`\begin{gathered} Q_s\,(1 + r + r^2) = Q_c \\[4pt] T_3 = -\tau\,\ln r \end{gathered}`,
    symbols: [{ tex: "T_3", key: "flytrap_T3", unit: "s" }, { tex: "r", key: "flytrap_r" }, FADES, SIGNAL, CRITICAL],
  },
  never: {
    tex: String.raw`\begin{gathered} \frac{Q_s}{1 - r} = Q_c \\[4pt] T_\infty = -\tau\,\ln r \end{gathered}`,
    symbols: [
      { tex: String.raw`T_\infty`, key: "flytrap_Tinf", unit: "s" },
      { tex: "r", key: "flytrap_r" },
      FADES,
      SIGNAL,
      CRITICAL,
    ],
  },
  typical: {
    tex: String.raw`\alpha = \frac{L^4\,\kappa^2}{h^2}`,
    symbols: [
      ALPHA,
      { tex: "L", key: "flytrap_L", unit: "m" },
      { tex: String.raw`\kappa`, key: "flytrap_kappa", unit: "1/m" },
      { tex: "h", key: "flytrap_h", unit: "m" },
    ],
  },
  critical: {
    tex: String.raw`\alpha_c \approx 0.8`,
    symbols: [{ tex: String.raw`\alpha_c`, key: "flytrap_alphac" }],
  },
  quick: {
    tex: String.raw`t_q \approx \tfrac{1}{10}\ \text{s}`,
    symbols: [{ tex: "t_q", key: "flytrap_tq", unit: "s" }],
  },
});
