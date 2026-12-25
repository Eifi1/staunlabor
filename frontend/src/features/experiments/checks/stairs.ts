import { exhibitChecks } from "../check-types";
import cases from "./stairs.json";

export const CHECKS = exhibitChecks(cases, {
  bilsen: {
    tex: String.raw`S(n) = \sqrt{(11.8 + 0.263\,n)^2 + (0.263\,n)^2}, \quad T(n) = \frac{2\,S(n)}{343}, \quad \tau(n) = T(n+1) - T(n), \quad f_m(n) = \frac{m}{\tau(n)}`,
    symbols: [
      { tex: "S", key: "stairs_S", unit: "m" },
      { tex: "n", key: "stairs_n" },
      { tex: "T(n)", key: "stairs_Tn", unit: "s" },
      { tex: String.raw`\tau`, key: "stairs_tau", unit: "s" },
      { tex: "f_m", key: "stairs_fm", unit: "Hz" },
      { tex: "m", key: "stairs_m" },
    ],
  },
  bilsen_end: {
    tex: String.raw`S(n) = \sqrt{(11.8 + 0.263\,n)^2 + (0.263\,n)^2}, \quad T(n) = \frac{2\,S(n)}{343}, \quad f_1(83) = \frac{1}{T(84) - T(83)}`,
    symbols: [
      { tex: "S", key: "stairs_S", unit: "m" },
      { tex: "n", key: "stairs_n" },
      { tex: "T(n)", key: "stairs_Tn", unit: "s" },
      { tex: "f_1", key: "stairs_f", unit: "Hz" },
    ],
  },
  span: {
    tex: String.raw`\Delta t = T(84) - T(-7) = \sum_{n=-7}^{83} \tau(n), \quad T(n) = \frac{2}{343}\sqrt{(11.8 + 0.263\,n)^2 + (0.263\,n)^2}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "stairs_dt", unit: "s" },
      { tex: "T(n)", key: "stairs_Tn", unit: "s" },
      { tex: String.raw`\tau`, key: "stairs_tau", unit: "s" },
      { tex: "n", key: "stairs_n" },
    ],
  },
  lubman: {
    tex: String.raw`f = \frac{c}{\sqrt{T^2 + H^2}} = 2\cdot\frac{c}{2\sqrt{T^2 + H^2}}, \quad c = 343\ \text{m/s}, \quad T = 0.262\ \text{m}, \quad H = 0.264\ \text{m}`,
    symbols: [
      { tex: "f", key: "stairs_f", unit: "Hz" },
      { tex: "c", key: "stairs_c", unit: "m/s" },
      { tex: "T", key: "stairs_T", unit: "m" },
      { tex: "H", key: "stairs_H", unit: "m" },
    ],
  },
  chantilly: {
    tex: String.raw`f = \frac{1}{\tau}, \quad \tau = \frac{24.337\ \text{ms}}{9}; \qquad f' = \frac{c}{2T}, \quad T = 17 \cdot 27\ \text{mm}`,
    symbols: [
      { tex: "f", key: "stairs_f", unit: "Hz" },
      { tex: String.raw`\tau`, key: "stairs_tau", unit: "s" },
      { tex: "f'", key: "stairs_flevel", unit: "Hz" },
      { tex: "c", key: "stairs_c", unit: "m/s" },
      { tex: "T", key: "stairs_T", unit: "m" },
    ],
  },
  far_field: {
    tex: String.raw`f = \frac{c}{2\,(T\cos\theta + H\sin\theta)}`,
    symbols: [
      { tex: "f", key: "stairs_f", unit: "Hz" },
      { tex: "c", key: "stairs_c", unit: "m/s" },
      { tex: "T", key: "stairs_T", unit: "m" },
      { tex: "H", key: "stairs_H", unit: "m" },
      { tex: String.raw`\theta`, key: "stairs_theta", unit: "°" },
    ],
  },
});
