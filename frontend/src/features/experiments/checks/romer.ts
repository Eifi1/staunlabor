import { exhibitChecks } from "../check-types";
import cases from "./romer.json";

export const CHECKS = exhibitChecks(cases, {
  crossing: {
    tex: String.raw`\Delta t = \frac{2R}{c} = 2 \cdot 8\ \text{min}\ 19\ \text{s}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "romer_late", unit: "s" },
      { tex: "R", key: "romer_R", unit: "m" },
      { tex: "c", key: "romer_c", unit: "m/s" },
    ],
  },
  roemer: {
    tex: String.raw`c' = \frac{2R}{\Theta}, \qquad \Theta = 22\ \text{min}`,
    symbols: [
      { tex: "c'", key: "romer_cown", unit: "m/s" },
      { tex: "R", key: "romer_R", unit: "m" },
      { tex: String.raw`\Theta`, key: "romer_theta", unit: "s" },
    ],
  },
  march: {
    tex: String.raw`T' = T + \Delta t(d + T) - \Delta t(d)`,
    symbols: [
      { tex: "T'", key: "romer_seen", unit: "h" },
      { tex: "T", key: "romer_T", unit: "h" },
      { tex: String.raw`\Delta t`, key: "romer_late", unit: "h" },
      { tex: "d", key: "romer_d", unit: "d" },
    ],
  },
  november: {
    tex: String.raw`\Delta t(131\ \text{d}) - \Delta t(37\ \text{d})`,
    symbols: [{ tex: String.raw`\Delta t`, key: "romer_late", unit: "s" }],
  },
  shadow: {
    tex: String.raw`\frac{1}{T} = \frac{1}{T_\text{Io}} - \frac{1}{T_\text{J}}`,
    symbols: [
      { tex: "T", key: "romer_T", unit: "h" },
      { tex: String.raw`T_\text{Io}`, key: "romer_TIo", unit: "h" },
      { tex: String.raw`T_\text{J}`, key: "romer_TJ", unit: "h" },
    ],
  },
  quadrature: {
    tex: String.raw`\Delta t = \frac{\sqrt{a^2 - R^2} - (a - R)}{c}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "romer_late", unit: "s" },
      { tex: "a", key: "romer_a", unit: "m" },
      { tex: "R", key: "romer_R", unit: "m" },
      { tex: "c", key: "romer_c", unit: "m/s" },
    ],
  },
});
