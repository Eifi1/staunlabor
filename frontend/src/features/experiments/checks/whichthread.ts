import { exhibitChecks } from "../check-types";
import cases from "./whichthread.json";

const TAU = { tex: String.raw`\tau`, key: "whichthread_tau", unit: "s" };
const OMEGA = { tex: String.raw`\omega`, key: "whichthread_omega", unit: "rad/s" };
const K = { tex: "k", key: "whichthread_k", unit: "N/m" };
const M = { tex: "m", key: "whichthread_m", unit: "kg" };
const G = { tex: "g", key: "whichthread_g", unit: "m/s²" };
const FB = { tex: "F_b", key: "whichthread_Fb", unit: "N" };
const X = { tex: "x", key: "whichthread_x", unit: "m" };
const XDD = { tex: String.raw`\ddot x`, key: "whichthread_xdd", unit: "m/s²" };
const T = { tex: "t", key: "whichthread_t", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  swing: {
    tex: String.raw`\begin{gathered} T = 2\pi\,\sqrt{\frac{m}{k}} \\ m = 0.5\ \text{kg} \\ k = 170\ \text{N/m} \end{gathered}`,
    symbols: [{ tex: "T", key: "whichthread_T", unit: "s" }, M, K],
  },
  jerk: {
    tex: String.raw`\begin{gathered} \frac{F_b}{\tau} = \frac{\omega\,F_b}{\pi} \\ \omega = \sqrt{\frac{k}{m}} \\ m = 0.05\ \text{kg} \\ k = 120\ \text{N/m} \end{gathered}`,
    symbols: [TAU, FB, OMEGA, M, K],
  },
  again: {
    tex: String.raw`\begin{gathered} \frac{F_b}{\tau} = \frac12\cdot\frac{\omega\,F_b}{\pi} \\ \omega = \sqrt{\frac{k}{m}} \\ m = 0.05\ \text{kg} \\ k = 120\ \text{N/m} \end{gathered}`,
    symbols: [TAU, FB, OMEGA, M, K],
  },
  slow: {
    tex: String.raw`\begin{gathered} m\,\ddot x = F_b\,\frac{t}{\tau} - k\,x \\ m\,g + k\,x = F_b \\ \tau = 1\ \text{s}, \quad F_b = 12\ \text{N} \end{gathered}`,
    symbols: [T, X, XDD, TAU, FB, K, M, G],
  },
  border: {
    tex: String.raw`\begin{gathered} m\,\ddot x = F_b\,\frac{t}{\tau} - k\,x \\ m\,g + k\,x(\tau) = F_b \\ F_b = 12\ \text{N} \end{gathered}`,
    symbols: [TAU, T, X, XDD, FB, K, M, G],
  },
  best: {
    tex: String.raw`\begin{gathered} \tau = \sqrt{u\,\sin u}\;\sqrt{\frac{F_b}{k\,g}} \\ \tan u = -u \\ F_b = 12\ \text{N} \\ k = 170\ \text{N/m} \end{gathered}`,
    symbols: [TAU, { tex: "u", key: "whichthread_u", unit: "rad" }, FB, K, G],
  },
});
