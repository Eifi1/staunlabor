import { exhibitChecks } from "../check-types";
import cases from "./cellsize.json";

const WAY = { tex: "t_w", key: "cellsize_tw", unit: "s" };
const HALF = { tex: "R", key: "cellsize_R", unit: "m" };
const D = { tex: "D", key: "cellsize_D", unit: "m²/s" };
const OUTSIDE = { tex: "p_0", key: "cellsize_p0", unit: "mmHg" };
const USED = { tex: "a", key: "cellsize_a", unit: "m³/(kg·s)" };
const OMEGA = { tex: String.raw`\Omega`, key: "cellsize_Omega", unit: "mmHg·kg/m³" };
const WIDEST = { tex: "d", key: "cellsize_d", unit: "m" };
const STOCK = { tex: String.raw`\tau`, key: "cellsize_tau", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  way: { tex: String.raw`t_w = \frac{R^2}{2\cdot 3\cdot D}`, symbols: [WAY, HALF, D] },
  middle: {
    tex: String.raw`p_m = p_0 - \frac{a\,\Omega\,R^2}{6D}`,
    symbols: [{ tex: "p_m", key: "cellsize_pm", unit: "mmHg" }, OUTSIDE, USED, OMEGA, HALF, D],
  },
  core: {
    tex: String.raw`p_0 = \frac{a\,\Omega}{6D}\left(R^2 + \frac{2\,r_k^3}{R} - 3\,r_k^2\right)`,
    symbols: [OUTSIDE, USED, OMEGA, D, HALF, { tex: "r_k", key: "cellsize_rk", unit: "m" }],
  },
  limit: {
    tex: String.raw`\begin{aligned} a &= \frac{q}{\tfrac43\pi\,r_z^3\,\rho} \\ d &= 2\sqrt{\frac{6\,D\,p_0}{a\,\Omega}} \end{aligned}`,
    symbols: [
      USED,
      { tex: "q", key: "cellsize_q", unit: "m³/s" },
      { tex: "r_z", key: "cellsize_rz", unit: "m" },
      { tex: String.raw`\rho`, key: "cellsize_rho", unit: "kg/m³" },
      WIDEST,
      D,
      OUTSIDE,
      OMEGA,
    ],
  },
  thread: { tex: String.raw`d = 2\sqrt{2\cdot 2\,D\,\tau}`, symbols: [WIDEST, D, STOCK] },
  skin: {
    tex: String.raw`s \approx \frac{3}{R}\,\sqrt{2\,D\,\tau}`,
    symbols: [{ tex: "s", key: "cellsize_s" }, HALF, D, STOCK],
  },
});
