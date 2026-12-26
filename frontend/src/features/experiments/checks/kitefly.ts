import { exhibitChecks } from "../check-types";
import cases from "./kitefly.json";

const LIFT = { tex: "L", key: "kitefly_L", unit: "N" };
const DRAG = { tex: "D", key: "kitefly_D", unit: "N" };
const WEIGHT = { tex: "W", key: "kitefly_W", unit: "N" };
const LIFT_C = { tex: "C_L", key: "kitefly_CL" };
const DRAG_C = { tex: "C_D", key: "kitefly_CD" };
const WIND = { tex: "V", key: "kitefly_V", unit: "m/s" };
const AIR = { tex: String.raw`\rho`, key: "kitefly_rho", unit: "kg/m³" };
const AREA = { tex: "A", key: "kitefly_A", unit: "m²" };

export const CHECKS = exhibitChecks(cases, {
  plate: {
    tex: String.raw`\begin{aligned} C_L &= \frac{2\pi\,\alpha}{\sqrt{1 + (2/\Lambda)^2} + 2/\Lambda} \\ &= \frac{2\pi \cdot 0.1745}{\sqrt{2} + 1} \end{aligned}`,
    symbols: [
      LIFT_C,
      { tex: String.raw`\alpha`, key: "kitefly_alpha", unit: "rad" },
      { tex: String.raw`\Lambda`, key: "kitefly_Lambda" },
    ],
  },
  square: {
    tex: String.raw`\frac{L_{10}}{L_5} = \left(\frac{10}{5}\right)^2`,
    symbols: [
      { tex: "L_{10}", key: "kitefly_L10", unit: "N" },
      { tex: "L_5", key: "kitefly_L5", unit: "N" },
    ],
  },
  pulled: {
    tex: String.raw`V = w + u = 2 + 1`,
    symbols: [WIND, { tex: "w", key: "kitefly_w", unit: "m/s" }, { tex: "u", key: "kitefly_u", unit: "m/s" }],
  },
  angle: {
    tex: String.raw`\begin{aligned} \tan\beta &= \frac{L - W}{D} \\ &= \frac{5.234 - 1.471}{3.355} \end{aligned}`,
    symbols: [{ tex: String.raw`\beta`, key: "kitefly_beta", unit: "°" }, LIFT, WEIGHT, DRAG],
  },
  least: {
    tex: String.raw`\begin{aligned} V_0 &= \sqrt{\frac{2\,W}{\rho\,A\,C_L}} \\ &= \sqrt{\frac{2 \cdot 1.471}{1.229 \cdot 0.5 \cdot 0.6814}} \end{aligned}`,
    symbols: [{ tex: "V_0", key: "kitefly_V0", unit: "m/s" }, WEIGHT, AIR, AREA, LIFT_C],
  },
  limit: {
    tex: String.raw`\tan\beta_\infty = \frac{C_L}{C_D} = \frac{0.6814}{0.4368}`,
    symbols: [{ tex: String.raw`\beta_\infty`, key: "kitefly_betainf", unit: "°" }, LIFT_C, DRAG_C],
  },
});
