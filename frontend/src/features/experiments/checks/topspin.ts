import { exhibitChecks } from "../check-types";
import cases from "./topspin.json";

/** The angles that land in, from the least to the largest. */
const ROOM = {
  tex: String.raw`\Delta\alpha = \alpha_2 - \alpha_1`,
  symbols: [
    { tex: String.raw`\Delta\alpha`, key: "topspin_alpha", unit: "°" },
    { tex: String.raw`\alpha_2`, key: "topspin_a2", unit: "°" },
    { tex: String.raw`\alpha_1`, key: "topspin_a1", unit: "°" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  level: {
    tex: String.raw`m\,\dot{\vec v} = m\,\vec g - D\,\hat v + L\,\hat n`,
    symbols: [
      { tex: "m", key: "topspin_m", unit: "kg" },
      { tex: String.raw`\vec v`, key: "topspin_vecv", unit: "m/s" },
      { tex: String.raw`\vec g`, key: "topspin_g", unit: "m/s²" },
      { tex: "D", key: "topspin_D", unit: "N" },
      { tex: "L", key: "topspin_L", unit: "N" },
      { tex: String.raw`\hat v`, key: "topspin_vhat" },
      { tex: String.raw`\hat n`, key: "topspin_nhat" },
    ],
  },
  spun: ROOM,
  plain: ROOM,
  lift: {
    tex: String.raw`C_L = \frac{1}{2 + v/u}\,, \quad u = r\,\omega`,
    symbols: [
      { tex: "C_L", key: "topspin_CL" },
      { tex: "v", key: "topspin_v", unit: "m/s" },
      { tex: "u", key: "topspin_u", unit: "m/s" },
      { tex: "r", key: "topspin_r", unit: "m" },
      { tex: String.raw`\omega`, key: "topspin_omega", unit: "rad/s" },
    ],
  },
  drag: {
    tex: String.raw`D = \tfrac{1}{2}\,\rho\,C_D\,A\,v^2`,
    symbols: [
      { tex: "D", key: "topspin_D", unit: "N" },
      { tex: String.raw`\rho`, key: "topspin_rho", unit: "kg/m³" },
      { tex: "C_D", key: "topspin_CD" },
      { tex: "A", key: "topspin_A", unit: "m²" },
      { tex: "v", key: "topspin_v", unit: "m/s" },
    ],
  },
  bounce: {
    tex: String.raw`\begin{aligned} v' - u' &= -e_x\,(v - u) \\ v' + \tfrac{2}{3}\,u' &= v + \tfrac{2}{3}\,u \end{aligned}`,
    symbols: [
      { tex: "v", key: "topspin_vx", unit: "m/s" },
      { tex: "u", key: "topspin_u", unit: "m/s" },
      { tex: "v'", key: "topspin_v1", unit: "m/s" },
      { tex: "u'", key: "topspin_u1", unit: "m/s" },
      { tex: "e_x", key: "topspin_ex" },
    ],
  },
});
