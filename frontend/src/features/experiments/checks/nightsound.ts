import { exhibitChecks } from "../check-types";
import cases from "./nightsound.json";

const H1 = { tex: "h", key: "nightsound_h", unit: "m" };
const LAYER = { tex: "H", key: "nightsound_H", unit: "m" };
const LIMIT = { tex: String.raw`\alpha_{\text{m}}`, key: "nightsound_alpham", unit: "°" };
const RADIUS = { tex: "R", key: "nightsound_R", unit: "m" };
const DISTANCE = { tex: "D", key: "nightsound_D", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  shadow: {
    tex: String.raw`\begin{aligned} x_{\text{S}} &= \frac{2T_0}{\beta}\left[\arcsin\sqrt{u}\right. \\ &\quad \left. + \sqrt{u(1 - u)}\right] \\ u &= \frac{\beta h}{T_0}, \quad \beta = 0.1\ \tfrac{\text{K}}{\text{m}} \end{aligned}`,
    symbols: [
      { tex: String.raw`x_{\text{S}}`, key: "nightsound_xS", unit: "m" },
      { tex: "T_0", key: "nightsound_T0", unit: "K" },
      { tex: String.raw`\beta`, key: "nightsound_beta", unit: "K/m" },
      H1,
      { tex: "u", key: "nightsound_u" },
    ],
  },
  shear: {
    tex: String.raw`7.5\ \tfrac{^\circ\text{C}}{\text{km}} \;\widehat{=}\; g = 4\ \tfrac{\text{m/s}}{\text{km}}`,
    symbols: [{ tex: "g", key: "nightsound_g", unit: "1/s" }],
  },
  even: {
    tex: String.raw`n = 1 + 1`,
    symbols: [{ tex: "n", key: "nightsound_n" }],
  },
  limit: {
    tex: String.raw`\begin{gathered} \cos\alpha_{\text{m}} = \frac{c(h)}{c(H)} \\ h = 1.6\ \text{m}, \quad H = 10\ \text{m} \end{gathered}`,
    symbols: [LIMIT, { tex: "c", key: "nightsound_c", unit: "m/s" }, H1, LAYER],
  },
  climb: {
    tex: String.raw`\begin{aligned} z &= H + (D - x_1 - x_2) \\ &\quad \cdot \frac{x_2}{R - H} \\ x_1 &= \sqrt{2Rh - h^2} \\ x_2 &= \sqrt{2RH - H^2} \end{aligned}`,
    symbols: [
      { tex: "z", key: "nightsound_z", unit: "m" },
      DISTANCE,
      RADIUS,
      LAYER,
      H1,
      { tex: "x_1", key: "nightsound_x1", unit: "m" },
      { tex: "x_2", key: "nightsound_x2", unit: "m" },
    ],
  },
  gain: {
    tex: String.raw`L = 10\,\lg\frac{D\,\sin\alpha_{\text{m}}}{H}`,
    symbols: [{ tex: "L", key: "nightsound_L", unit: "dB" }, DISTANCE, LIMIT, LAYER],
  },
});
