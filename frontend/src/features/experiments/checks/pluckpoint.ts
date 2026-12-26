import { exhibitChecks } from "../check-types";
import cases from "./pluckpoint.json";

const NUMBER = { tex: "n", key: "pluckpoint_n" };
const PLUCK = { tex: String.raw`\beta`, key: "pluckpoint_beta" };
const TOUCH = { tex: String.raw`\varphi`, key: "pluckpoint_phi" };
const LENGTH = { tex: "L", key: "pluckpoint_L", unit: "m" };
const PULL = { tex: "T", key: "pluckpoint_T", unit: "N" };
const MASS = { tex: String.raw`\mu`, key: "pluckpoint_mu", unit: "kg/m" };
const TONE = { tex: "f", key: "pluckpoint_f", unit: "Hz" };
const SHARE = { tex: "S", key: "pluckpoint_S" };
const GRIP = { tex: "g", key: "pluckpoint_g" };
const RATE = { tex: String.raw`\gamma_1`, key: "pluckpoint_gamma", unit: "1/s" };

export const CHECKS = exhibitChecks(cases, {
  middle: {
    tex: String.raw`\begin{gathered} \beta = \varphi = \tfrac12 \\ S = 0 \end{gathered}`,
    symbols: [PLUCK, TOUCH, SHARE],
  },
  third: {
    tex: String.raw`\begin{gathered} \beta = \varphi = \tfrac13 \\ S = 0 \end{gathered}`,
    symbols: [PLUCK, TOUCH, SHARE],
  },
  twelfth: {
    tex: String.raw`\begin{aligned} f &= \frac{n}{2L}\sqrt{\frac{T}{\mu}}, \quad n = 3 \\ &= \frac{3}{2}\sqrt{\frac{121}{0.0025}} \end{aligned}`,
    symbols: [TONE, NUMBER, LENGTH, PULL, MASS],
  },
  quarter: {
    tex: String.raw`\begin{aligned} f &= \frac{n}{2L}\sqrt{\frac{T}{\mu}}, \quad n = 4 \\ &= \frac{4}{2}\sqrt{\frac{121}{0.0025}} \end{aligned}`,
    symbols: [TONE, NUMBER, LENGTH, PULL, MASS],
  },
  power: {
    tex: String.raw`\begin{aligned} \gamma_1 &= \frac{g\sqrt{T\mu}}{\mu L}\,\sin^2\frac{\pi}{3} \\ &= \frac{0.11}{0.0025}\cdot\frac34 \end{aligned}`,
    symbols: [RATE, GRIP, PULL, MASS, LENGTH],
  },
  passes: {
    tex: String.raw`\begin{aligned} \gamma_1 &= \frac{1}{L}\sqrt{\frac{T}{\mu}}\;\ln\frac{2+g}{2-g} \\ &= 220\,\ln\frac{2.2}{1.8} \end{aligned}`,
    symbols: [RATE, GRIP, PULL, MASS, LENGTH],
  },
});
