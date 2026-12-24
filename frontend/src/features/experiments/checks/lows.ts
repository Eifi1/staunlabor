import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./lows.json";

/** The wind round a low: what sets the Coriolis parameter, and the low's own shape. */
const LOWS_F: CheckSymbol = { tex: "f", key: "lows_f", unit: "1/s" };
const LOWS_LOW: CheckSymbol[] = [
  { tex: "R", key: "lows_R", unit: "m" },
  { tex: String.raw`\Delta p_0`, key: "lows_dp", unit: "Pa" },
  { tex: String.raw`\rho`, key: "lows_rho", unit: "kg/m³" },
  { tex: "a", key: "lows_a", unit: "m" },
];

export const CHECKS = exhibitChecks(cases, {
  swing: {
    tex: String.raw`T = \frac{2\pi}{f}, \qquad f = 2\,\Omega\,\sin\varphi = 10^{-4}\ \text{1/s}`,
    symbols: [
      { tex: "T", key: "lows_T", unit: "s" },
      LOWS_F,
      { tex: String.raw`\Omega`, key: "lows_Omega", unit: "1/s" },
      { tex: String.raw`\varphi`, key: "lows_phi", unit: "°" },
    ],
  },
  straight: {
    tex: String.raw`v_g = \frac{1}{\rho\,f}\,\frac{\Delta p}{\Delta n}, \qquad \frac{\Delta p}{\Delta n} = \frac{2000\ \text{Pa}}{800\ \text{km}}, \quad f = 1.1 \cdot 10^{-4}\ \text{1/s}`,
    symbols: [
      { tex: "v_g", key: "lows_vg", unit: "m/s" },
      { tex: String.raw`\rho`, key: "lows_rho", unit: "kg/m³" },
      LOWS_F,
      { tex: String.raw`\frac{\Delta p}{\Delta n}`, key: "lows_slope", unit: "Pa/m" },
    ],
  },
  round: {
    tex: String.raw`v = \frac{f\,r}{2}\left(\sqrt{1 + \frac{4\,v_g}{f\,r}} - 1\right), \qquad v_g = 10\ \text{m/s}, \quad r = 500\ \text{km}`,
    symbols: [
      { tex: "v", key: "lows_v", unit: "m/s" },
      { tex: "v_g", key: "lows_vg", unit: "m/s" },
      LOWS_F,
      { tex: "r", key: "lows_r", unit: "m" },
    ],
  },
  drag: {
    tex: String.raw`\tan\alpha = \frac{K}{f}, \qquad K = \frac{b_D\,w_B}{z_i} = 6.1 \cdot 10^{-5}\ \text{1/s}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "lows_alpha", unit: "°" },
      { tex: "K", key: "lows_K", unit: "1/s" },
      LOWS_F,
      { tex: "b_D", key: "lows_bD" },
      { tex: "w_B", key: "lows_wB", unit: "m/s" },
      { tex: "z_i", key: "lows_zi", unit: "m" },
    ],
  },
  nearest: {
    tex: String.raw`\left(\frac{f\,(R^2 - r^2)}{2\,r}\right)^2 = \frac{2\,\Delta p_0}{\rho}\left(e^{-r^2/2a^2} - e^{-R^2/2a^2}\right), \qquad R = 600\ \text{km}`,
    symbols: [{ tex: "r", key: "lows_rn", unit: "m" }, LOWS_F, ...LOWS_LOW],
  },
  equator: {
    tex: String.raw`v^2 = \frac{2\,\Delta p_0}{\rho}\left(e^{-r^2/2a^2} - e^{-R^2/2a^2}\right), \qquad R = 600\ \text{km}, \quad r = 50\ \text{km}`,
    symbols: [{ tex: "v", key: "lows_v", unit: "m/s" }, { tex: "r", key: "lows_r", unit: "m" }, ...LOWS_LOW],
  },
});
