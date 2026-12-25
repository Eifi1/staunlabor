import { exhibitChecks } from "../check-types";
import cases from "./planetary.json";

export const CHECKS = exhibitChecks(cases, {
  low: {
    tex: String.raw`i = \frac{N_r}{N_s + N_r} = \frac{60}{20 + 60} = \frac{3}{4}`,
    symbols: [
      { tex: "i", key: "planetary_i" },
      { tex: "N_s", key: "planetary_Ns" },
      { tex: "N_r", key: "planetary_Nr" },
    ],
  },
  high: {
    tex: String.raw`i = \frac{N_s + N_r}{N_r} = \frac{20 + 60}{60} = \frac{4}{3}`,
    symbols: [
      { tex: "i", key: "planetary_i" },
      { tex: "N_s", key: "planetary_Ns" },
      { tex: "N_r", key: "planetary_Nr" },
    ],
  },
  super_wide: {
    tex: String.raw`\begin{gathered} i = \frac{N_s + N_r}{N_r} \\[0.4em] = \frac{20 + 52}{52} = 1.384\ldots \end{gathered}`,
    symbols: [
      { tex: "i", key: "planetary_i" },
      { tex: "N_s", key: "planetary_Ns" },
      { tex: "N_r", key: "planetary_Nr" },
    ],
  },
  ring_held: {
    tex: String.raw`i = \frac{N_s}{N_s + N_r} = \frac{24}{24 + 56}`,
    symbols: [
      { tex: "i", key: "planetary_i" },
      { tex: "N_s", key: "planetary_Ns" },
      { tex: "N_r", key: "planetary_Nr" },
    ],
  },
  backwards: {
    tex: String.raw`i = -\frac{N_s}{N_r} = -\frac{24}{56}`,
    symbols: [
      { tex: "i", key: "planetary_i" },
      { tex: "N_s", key: "planetary_Ns" },
      { tex: "N_r", key: "planetary_Nr" },
    ],
  },
  axle: {
    tex: String.raw`\frac{\tau_s}{\tau_r} = \frac{N_s}{N_r} = \frac{20}{60}`,
    symbols: [
      { tex: String.raw`\tau_s`, key: "planetary_ts", unit: "N·m" },
      { tex: String.raw`\tau_r`, key: "planetary_tr", unit: "N·m" },
      { tex: "N_s", key: "planetary_Ns" },
      { tex: "N_r", key: "planetary_Nr" },
    ],
  },
});
