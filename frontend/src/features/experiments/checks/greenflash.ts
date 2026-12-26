import { exhibitChecks } from "../check-types";
import cases from "./greenflash.json";

export const CHECKS = exhibitChecks(cases, {
  green_time: {
    tex: String.raw`\begin{gathered} \Delta t = \frac{\Delta R}{\omega} \\ \Delta R = 0.231' = 13.9'' \\ \omega = 15''/\text{s} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "greenflash_dt", unit: "s" },
      { tex: String.raw`\Delta R`, key: "greenflash_dR", unit: "″" },
      { tex: String.raw`\omega`, key: "greenflash_omega", unit: "″/s" },
    ],
  },
  lift: {
    tex: String.raw`R = 50' - 16' = 34'`,
    symbols: [{ tex: "R", key: "greenflash_R", unit: "′" }],
  },
  dip: {
    tex: String.raw`\begin{gathered} \psi = \sqrt{\frac{2\,H\,(1 - k)}{r}} \\ H = 4\ \text{m}, \quad k = \tfrac{1}{6} \\ r = 6.4 \cdot 10^6\ \text{m} \end{gathered}`,
    symbols: [
      { tex: String.raw`\psi`, key: "greenflash_psi", unit: "rad" },
      { tex: "H", key: "greenflash_H", unit: "m" },
      { tex: "k", key: "greenflash_k" },
      { tex: "r", key: "greenflash_r", unit: "m" },
    ],
  },
  mirage_dip: {
    tex: String.raw`\begin{gathered} \psi^2 = \psi_0^2 + 2\,(n - 1)\,\frac{\Delta T}{T} \\ n - 1 = 2.77 \cdot 10^{-4} \\ \Delta T = 1\ \text{K}, \quad T = 289.15\ \text{K} \end{gathered}`,
    symbols: [
      { tex: String.raw`\psi`, key: "greenflash_psi", unit: "rad" },
      { tex: String.raw`\psi_0`, key: "greenflash_psi0", unit: "rad" },
      { tex: "n", key: "greenflash_n" },
      { tex: String.raw`\Delta T`, key: "greenflash_dT", unit: "K" },
      { tex: "T", key: "greenflash_T", unit: "K" },
    ],
  },
  sinks: {
    tex: String.raw`\begin{gathered} v = \omega\,\frac{\sqrt{\cos^2\varphi - \sin^2 h}}{\cos h} \\ \varphi = 60^\circ, \quad h = -50' \end{gathered}`,
    symbols: [
      { tex: "v", key: "greenflash_v", unit: "″/s" },
      { tex: String.raw`\omega`, key: "greenflash_omega", unit: "″/s" },
      { tex: String.raw`\varphi`, key: "greenflash_phi", unit: "°" },
      { tex: "h", key: "greenflash_h", unit: "′" },
    ],
  },
});
