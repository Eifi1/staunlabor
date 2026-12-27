import { exhibitChecks } from "../check-types";
import cases from "./robotarm.json";

const UPPER = { tex: "a", key: "robotarm_a", unit: "cm" };
const FORE = { tex: "b", key: "robotarm_b", unit: "cm" };
const SHOULDER = { tex: String.raw`\theta_1`, key: "robotarm_theta1", unit: "°" };
const ELBOW = { tex: String.raw`\theta_2`, key: "robotarm_theta2", unit: "°" };
const WAY = { tex: "r", key: "robotarm_r", unit: "cm" };
const CUP = { tex: "x,\\ y", key: "robotarm_xy", unit: "cm" };

export const CHECKS = exhibitChecks(cases, {
  forward: {
    tex: String.raw`\begin{aligned} x_H &= a\cos\theta_1 + b\cos(\theta_1 + \theta_2) \\ &= 40\cos 20^\circ + 30\cos 60^\circ \end{aligned}`,
    symbols: [{ tex: "x_H", key: "robotarm_xh", unit: "cm" }, UPPER, FORE, SHOULDER, ELBOW],
  },
  elbow: {
    tex: String.raw`\begin{gathered} \cos\beta = \frac{a^2 + b^2 - x^2 - y^2}{2ab} \\[4pt] \theta_2 = \beta - 180^\circ \end{gathered}`,
    symbols: [{ tex: String.raw`\beta`, key: "robotarm_beta", unit: "°" }, UPPER, FORE, CUP, ELBOW],
  },
  shoulder: {
    tex: String.raw`\begin{aligned} \theta_1 &= \operatorname{atan2}(y,\,x) - \alpha \\ \alpha &= \operatorname{atan2}(b\sin\theta_2, \\ &\qquad\quad a + b\cos\theta_2) \end{aligned}`,
    symbols: [SHOULDER, CUP, { tex: String.raw`\alpha`, key: "robotarm_alpha", unit: "°" }, UPPER, FORE, ELBOW],
  },
  ring: {
    tex: String.raw`\begin{aligned} d &= (a - b) - r \\ &= (45 - 20) - 15 \end{aligned}`,
    symbols: [{ tex: "d", key: "robotarm_d", unit: "cm" }, UPPER, FORE, WAY],
  },
  last: {
    tex: String.raw`\tan\frac{\theta_2}{2} = \sqrt{\frac{(a + b)^2 - r^2}{r^2 - (a - b)^2}}`,
    symbols: [ELBOW, UPPER, FORE, WAY],
  },
  rate: {
    tex: String.raw`\begin{gathered} w = \frac{r}{\sqrt{a^2 b^2 - q^2}} \\[4pt] q = \frac{r^2 - a^2 - b^2}{2} \end{gathered}`,
    symbols: [
      { tex: "w", key: "robotarm_w", unit: "rad/cm" },
      WAY,
      UPPER,
      FORE,
      { tex: "q", key: "robotarm_q", unit: "cm²" },
    ],
  },
});
