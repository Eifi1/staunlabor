import { exhibitChecks } from "../check-types";
import cases from "./shortestflight.json";

const RADIUS = { tex: "R", key: "shortestflight_R", unit: "km" };
const GREAT = { tex: "d", key: "shortestflight_d", unit: "km" };
const ANGLE = { tex: "c", key: "shortestflight_c", unit: "rad" };
const TOWNS = { tex: String.raw`\varphi_1,\ \varphi_2`, key: "shortestflight_phi12", unit: "°" };
const APART = { tex: String.raw`\Delta\lambda`, key: "shortestflight_dlam", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  distance: {
    tex: String.raw`\begin{gathered} d = R\,c \\ c = 168.56^\circ \cdot \frac{\pi}{180^\circ} \end{gathered}`,
    symbols: [GREAT, ANGLE, RADIUS],
  },
  course: {
    tex: String.raw`\begin{gathered} \tan\alpha_1 = \frac{z}{n} \\ z = \cos\varphi_2 \sin\Delta\lambda \\ \begin{aligned} n ={}& \cos\varphi_1 \sin\varphi_2 \\ &- \sin\varphi_1 \cos\varphi_2 \cos\Delta\lambda \end{aligned} \end{gathered}`,
    symbols: [
      { tex: String.raw`\alpha_1`, key: "shortestflight_alpha1", unit: "°" },
      { tex: "z", key: "shortestflight_z" },
      { tex: "n", key: "shortestflight_n" },
      TOWNS,
      APART,
    ],
  },
  sixty_great: {
    tex: String.raw`\begin{gathered} \cos c = \sin^2 60^\circ \\ {}+ \cos^2 60^\circ \cos 90^\circ \\ d = R\,c \end{gathered}`,
    symbols: [GREAT, ANGLE, RADIUS],
  },
  sixty_line: {
    tex: String.raw`\ell = R \cos 60^\circ \cdot \frac{\pi}{2}`,
    symbols: [{ tex: String.raw`\ell`, key: "shortestflight_l", unit: "km" }, RADIUS],
  },
  furthest: {
    tex: String.raw`\begin{gathered} \sin\varphi = \cos\alpha_0 \sin\sigma \\ \alpha_0 = -56.74^\circ, \quad \sigma = -90^\circ \end{gathered}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "shortestflight_phi", unit: "°" },
      { tex: String.raw`\alpha_0`, key: "shortestflight_alpha0", unit: "°" },
      { tex: String.raw`\sigma`, key: "shortestflight_sigma", unit: "°" },
    ],
  },
  string: {
    tex: String.raw`\begin{gathered} L = R\,(c_1 + c_2) \\ \begin{aligned} \cos c_i ={}& \sin\varphi_i \sin\varphi_f \\ &+ \cos\varphi_i \cos\varphi_f \cos\tfrac{\Delta\lambda}{2} \end{aligned} \end{gathered}`,
    symbols: [
      { tex: "L", key: "shortestflight_L", unit: "km" },
      { tex: String.raw`c_1,\ c_2`, key: "shortestflight_c12", unit: "rad" },
      { tex: String.raw`\varphi_i`, key: "shortestflight_phi12", unit: "°" },
      { tex: String.raw`\varphi_f`, key: "shortestflight_phif", unit: "°" },
      APART,
      RADIUS,
    ],
  },
});
