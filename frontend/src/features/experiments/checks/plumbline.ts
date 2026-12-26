import { exhibitChecks } from "../check-types";
import cases from "./plumbline.json";

const LEAN = { tex: String.raw`\theta`, key: "plumbline_theta", unit: "rad" };
const ROCK = { tex: String.raw`\rho`, key: "plumbline_rho", unit: "kg/m³" };
const EARTH = { tex: String.raw`\rho_E`, key: "plumbline_rhoE", unit: "kg/m³" };
const RADIUS = { tex: "R", key: "plumbline_R", unit: "m" };
const PULL = { tex: "s", key: "plumbline_s", unit: "m" };
const TAN = String.raw`\tan\theta = \frac{\rho\,s}{\tfrac{4}{3}\,\pi\,\rho_E\,R}`;

export const CHECKS = exhibitChecks(cases, {
  newton: { tex: TAN, symbols: [LEAN, ROCK, PULL, EARTH, RADIUS] },
  half_ball: {
    tex: String.raw`\begin{gathered} \tan\theta = \frac{\rho\,b}{2\,\rho_E\,R}, \\ b = 1000\ \text{m} \end{gathered}`,
    symbols: [LEAN, ROCK, { tex: "b", key: "plumbline_b", unit: "m" }, EARTH, RADIUS],
  },
  hutton: {
    tex: String.raw`\rho_E = \frac{\rho\,s}{\tfrac{4}{3}\,\pi\,R\,\tan 5.8''}`,
    symbols: [EARTH, ROCK, PULL, RADIUS],
  },
  best_place: {
    tex: String.raw`\begin{gathered} d = b\,(1 - x), \\ b = 115.2\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "d", key: "plumbline_d", unit: "m" },
      { tex: "b", key: "plumbline_b", unit: "m" },
      { tex: "x", key: "plumbline_x" },
    ],
  },
  stars: {
    tex: String.raw`\begin{gathered} \zeta = \frac{D}{R} + 2\,\theta, \\ D = 170\ \text{m} \end{gathered}`,
    symbols: [
      { tex: String.raw`\zeta`, key: "plumbline_zeta", unit: "rad" },
      { tex: "D", key: "plumbline_D", unit: "m" },
      RADIUS,
      LEAN,
    ],
  },
  pyramid: {
    tex: String.raw`2\,\theta = \frac{2\,\rho\,s}{\tfrac{4}{3}\,\pi\,\rho_E\,R}`,
    symbols: [LEAN, ROCK, PULL, EARTH, RADIUS],
  },
});
