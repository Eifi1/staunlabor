import { exhibitChecks } from "../check-types";
import cases from "./doorhandle.json";

export const CHECKS = exhibitChecks(cases, {
  felt: {
    tex: String.raw`\begin{aligned} Q &= C\,U \\ C &= 100\ \text{pF}, \quad U = 2000\ \text{V} \end{aligned}`,
    symbols: [
      { tex: "Q", key: "doorhandle_Q", unit: "C" },
      { tex: "C", key: "doorhandle_C", unit: "F" },
      { tex: "U", key: "doorhandle_U", unit: "V" },
    ],
  },
  energy: {
    tex: String.raw`\begin{aligned} E &= \tfrac12\,C\,U^2 \\ C &= 300\ \text{pF}, \quad U = 20\ \text{kV} \end{aligned}`,
    symbols: [
      { tex: "E", key: "doorhandle_E", unit: "J" },
      { tex: "C", key: "doorhandle_C", unit: "F" },
      { tex: "U", key: "doorhandle_U", unit: "V" },
    ],
  },
  gap: {
    tex: String.raw`\begin{aligned} d &= d_1 + (d_2 - d_1)\,\frac{U - U_1}{U_2 - U_1} \\ U &= 5\ \text{kV} \end{aligned}`,
    symbols: [
      { tex: "d", key: "doorhandle_d", unit: "mm" },
      { tex: "U", key: "doorhandle_U", unit: "kV" },
      { tex: "d_1, d_2", key: "doorhandle_d12", unit: "mm" },
      { tex: "U_1, U_2", key: "doorhandle_U12", unit: "kV" },
    ],
  },
  peak: {
    tex: String.raw`I_0 = \frac{U}{R_K} = \frac{2000\ \text{V}}{1500\ \Omega}`,
    symbols: [
      { tex: "I_0", key: "doorhandle_I0", unit: "A" },
      { tex: "U", key: "doorhandle_U", unit: "V" },
      { tex: "R_K", key: "doorhandle_RK", unit: "Ω" },
    ],
  },
  gone: {
    tex: String.raw`\begin{aligned} \frac{I}{I_0} &= e^{-t/\tau}, \quad t = 1000\ \text{ns} \\ \tau &= 1500\ \Omega \cdot 100\ \text{pF} \end{aligned}`,
    symbols: [
      { tex: "I", key: "doorhandle_I", unit: "A" },
      { tex: "I_0", key: "doorhandle_I0", unit: "A" },
      { tex: "t", key: "doorhandle_t", unit: "ns" },
      { tex: String.raw`\tau`, key: "doorhandle_tau", unit: "ns" },
    ],
  },
  shoes: {
    tex: String.raw`\begin{aligned} U &= \frac{q}{T}\,R \\ q &= 0.08\ \text{µC}, \quad T = 0.5\ \text{s} \\ R &= 100\ \text{M}\Omega \end{aligned}`,
    symbols: [
      { tex: "U", key: "doorhandle_U", unit: "V" },
      { tex: "q", key: "doorhandle_q", unit: "C" },
      { tex: "T", key: "doorhandle_T", unit: "s" },
      { tex: "R", key: "doorhandle_R", unit: "Ω" },
    ],
  },
});
