import { exhibitChecks } from "../check-types";
import cases from "./electricfence.json";

export const CHECKS = exhibitChecks(cases, {
  touched: {
    tex: String.raw`\begin{aligned} U_R &= U_0\,\frac{R}{R_i + R} \\ U_0 &= 8000\ \text{V} \\ R &= R_i = 500\ \Omega \end{aligned}`,
    symbols: [
      { tex: "U_R", key: "electricfence_UR", unit: "V" },
      { tex: "U_0", key: "electricfence_U0", unit: "V" },
      { tex: "R", key: "electricfence_R", unit: "Ω" },
      { tex: "R_i", key: "electricfence_Ri", unit: "Ω" },
    ],
  },
  charge: {
    tex: String.raw`\begin{aligned} Q &= \frac{2E}{U_0} \\ E &= 5\ \text{J}, \quad U_0 = 10\,000\ \text{V} \end{aligned}`,
    symbols: [
      { tex: "Q", key: "electricfence_Q", unit: "C" },
      { tex: "E", key: "electricfence_E", unit: "J" },
      { tex: "U_0", key: "electricfence_U0", unit: "V" },
    ],
  },
  duration: {
    tex: String.raw`\begin{aligned} T_{95} &= \tfrac12\,\tau\,\ln 20 \\ \tau &= 1000\ \Omega \cdot 93.75\ \text{nF} \end{aligned}`,
    symbols: [
      { tex: "T_{95}", key: "electricfence_T95", unit: "s" },
      { tex: String.raw`\tau`, key: "electricfence_tau", unit: "s" },
    ],
  },
  short: {
    tex: String.raw`\begin{aligned} Q_F &= Q_W + k\,t \\ Q_W &= 1\ \text{mC}, \quad t = 0.001\ \text{ms} \\ k &= 0.494\ \text{mC/ms} \end{aligned}`,
    symbols: [
      { tex: "Q_F", key: "electricfence_QF", unit: "mC" },
      { tex: "Q_W", key: "electricfence_QW", unit: "mC" },
      { tex: "k", key: "electricfence_k", unit: "mC/ms" },
      { tex: "t", key: "electricfence_t", unit: "ms" },
    ],
  },
  long: {
    tex: String.raw`\begin{aligned} Q_F &= I_L\,t \\ I_L &= 0.038\ \text{A}, \quad t = 300\ \text{s} \end{aligned}`,
    symbols: [
      { tex: "Q_F", key: "electricfence_QF", unit: "C" },
      { tex: "I_L", key: "electricfence_IL", unit: "A" },
      { tex: "t", key: "electricfence_t", unit: "s" },
    ],
  },
  socket: {
    tex: String.raw`\begin{aligned} t &= \frac{Q_F\,R}{U} \\ Q_F &= 100\ \text{mC}, \quad U = 230\ \text{V} \\ R &= 1000\ \Omega \end{aligned}`,
    symbols: [
      { tex: "t", key: "electricfence_t", unit: "ms" },
      { tex: "Q_F", key: "electricfence_QF", unit: "mC" },
      { tex: "R", key: "electricfence_R", unit: "Ω" },
      { tex: "U", key: "electricfence_U", unit: "V" },
    ],
  },
});
