import { exhibitChecks } from "../check-types";
import cases from "./eggstrength.json";

const PULL = { tex: String.raw`\sigma`, key: "eggstrength_sigma", unit: "MPa" };
const SHARE = { tex: "c", key: "eggstrength_c" };
const FORCE = { tex: "F", key: "eggstrength_F", unit: "N" };
const THICK = { tex: "t", key: "eggstrength_t", unit: "mm" };
const RADIUS = { tex: "R", key: "eggstrength_R", unit: "mm" };
const NU = { tex: String.raw`\nu`, key: "eggstrength_nu" };

export const CHECKS = exhibitChecks(cases, {
  inside: {
    tex: String.raw`\begin{gathered}\sigma = c\,\frac{F}{t^2} \\ c = 1.24\end{gathered}`,
    symbols: [PULL, SHARE, FORCE, THICK],
  },
  outside: {
    tex: String.raw`\begin{gathered}\sigma = c\,\frac{F}{t^2} \\ c = 0.0451\end{gathered}`,
    symbols: [PULL, SHARE, FORCE, THICK],
  },
  ring: {
    tex: String.raw`\varphi = \frac{s}{R}\cdot\frac{180°}{\pi}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "eggstrength_phi", unit: "°" },
      { tex: "s", key: "eggstrength_s", unit: "mm" },
      RADIUS,
    ],
  },
  breaks: {
    tex: String.raw`F_B = \frac{S\,t^2}{c}`,
    symbols: [
      { tex: "F_B", key: "eggstrength_FB", unit: "N" },
      { tex: "S", key: "eggstrength_S", unit: "MPa" },
      THICK,
      SHARE,
    ],
  },
  dent: {
    tex: String.raw`\begin{gathered}w = \frac{F\,R}{8\sqrt{\kappa\,Y}} \\ \kappa = \frac{E\,t^3}{12\,(1-\nu^2)} \\ Y = E\,t\end{gathered}`,
    symbols: [
      { tex: "w", key: "eggstrength_w", unit: "mm" },
      FORCE,
      RADIUS,
      { tex: String.raw`\kappa`, key: "eggstrength_kappa", unit: "N·mm" },
      { tex: "Y", key: "eggstrength_Y", unit: "N/mm" },
      { tex: "E", key: "eggstrength_E", unit: "MPa" },
      THICK,
      NU,
    ],
  },
  waves: {
    tex: String.raw`\begin{gathered}\sigma = \frac{F}{\pi\,t^2}\int_0^\infty \frac{J_1(k\,m)}{m}\,g\,\mathrm{d}k \\ g = \frac{3(1+\nu)\,k^2 + \sqrt{3(1-\nu^2)}}{1 + k^4}\end{gathered}`,
    symbols: [
      PULL,
      FORCE,
      THICK,
      { tex: "k", key: "eggstrength_k" },
      { tex: "m", key: "eggstrength_m" },
      { tex: "J_1", key: "eggstrength_J1" },
      { tex: "g", key: "eggstrength_g" },
      NU,
    ],
  },
});
