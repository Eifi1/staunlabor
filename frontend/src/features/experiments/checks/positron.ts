import { exhibitChecks } from "../check-types";
import cases from "./positron.json";

export const CHECKS = exhibitChecks(cases, {
  energy: {
    tex: String.raw`\begin{gathered} E = m\,c^2 \\[0.4em] = \tfrac{9.109 \cdot 10^{-31} \cdot 299\,792\,458^2}{1.602 \cdot 10^{-19}}\ \text{eV} \end{gathered}`,
    symbols: [
      { tex: "E", key: "positron_E", unit: "eV" },
      { tex: "m", key: "positron_m", unit: "kg" },
      { tex: "c", key: "positron_c", unit: "m/s" },
    ],
  },
  bent: {
    tex: String.raw`\delta = \frac{D}{4}\,\alpha \approx 0.0022\,D`,
    symbols: [
      { tex: String.raw`\delta`, key: "positron_delta", unit: "mm" },
      { tex: "D", key: "positron_D", unit: "mm" },
      { tex: String.raw`\alpha`, key: "positron_alpha", unit: "rad" },
    ],
  },
  direct: {
    tex: String.raw`\Delta x = \frac{c\,\Delta t}{2}, \qquad \Delta t = 26\ \text{ps}`,
    symbols: [
      { tex: String.raw`\Delta x`, key: "positron_dx", unit: "m" },
      { tex: "c", key: "positron_c", unit: "m/s" },
      { tex: String.raw`\Delta t`, key: "positron_dt", unit: "s" },
    ],
  },
  spread: {
    tex: String.raw`\Delta x = \frac{c\,\Delta t}{2}, \qquad \Delta t = 179\ \text{ps}`,
    symbols: [
      { tex: String.raw`\Delta x`, key: "positron_dx", unit: "m" },
      { tex: "c", key: "positron_c", unit: "m/s" },
      { tex: String.raw`\Delta t`, key: "positron_dt", unit: "s" },
    ],
  },
  hill: {
    tex: String.raw`b(r) = \frac{N}{\pi\,r} \ \Rightarrow\ \frac{b(r)}{b(2r)} = 2`,
    symbols: [
      { tex: "b", key: "positron_b", unit: "1/mm" },
      { tex: "N", key: "positron_N" },
      { tex: "r", key: "positron_r", unit: "mm" },
    ],
  },
  ring: {
    tex: String.raw`\begin{gathered} f = \frac{N}{\pi\,(r_2^2 - r_1^2)} \\[0.4em] = \frac{10^6}{\pi\,(64^2 - 32^2)} \end{gathered}`,
    symbols: [
      { tex: "f", key: "positron_f", unit: "1/mm²" },
      { tex: "N", key: "positron_N" },
      { tex: "r_1, r_2", key: "positron_r12", unit: "mm" },
    ],
  },
});
