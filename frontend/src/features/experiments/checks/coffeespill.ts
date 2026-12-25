import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./coffeespill.json";

const OWN: CheckSymbol = { tex: String.raw`\omega`, key: "coffeespill_omega", unit: "rad/s" };
const HERTZ: CheckSymbol = { tex: "f_0", key: "coffeespill_f0", unit: "Hz" };
const PULL: CheckSymbol = { tex: "g", key: "coffeespill_g", unit: "m/s²" };
const ROOT: CheckSymbol = { tex: "k", key: "coffeespill_k" };
const RADIUS: CheckSymbol = { tex: "R", key: "coffeespill_R", unit: "m" };
const DEPTH: CheckSymbol = { tex: "h", key: "coffeespill_h", unit: "m" };
const SHARE: CheckSymbol = { tex: String.raw`\Gamma`, key: "coffeespill_Gamma" };
const DYING: CheckSymbol = { tex: String.raw`\gamma`, key: "coffeespill_gamma", unit: "1/s" };
const WAVE: CheckSymbol = { tex: "A", key: "coffeespill_A", unit: "m" };
const PUSH: CheckSymbol = { tex: String.raw`\Omega`, key: "coffeespill_Omega", unit: "rad/s" };

const own = {
  tex: String.raw`\begin{aligned}
    f_0 &= \frac{\omega}{2\pi} \\
    \omega^2 &= \frac{g\,k}{R}\,\tanh\frac{k\,h}{R}
  \end{aligned}`,
  symbols: [HERTZ, OWN, PULL, ROOT, RADIUS, DEPTH],
};

export const CHECKS = exhibitChecks(cases, {
  mug: own,
  bowl: own,
  steps: {
    tex: String.raw`A = \frac{\Gamma\,X_1\,\Omega^2}{\sqrt{(\omega^2 - \Omega^2)^2 + (2\gamma\,\Omega)^2}}`,
    symbols: [WAVE, SHARE, { tex: "X_1", key: "coffeespill_X1", unit: "m" }, PUSH, OWN, DYING],
  },
  fits: {
    tex: String.raw`A = \frac{\Gamma\,X_2\,\omega}{2\gamma}`,
    symbols: [WAVE, SHARE, { tex: "X_2", key: "coffeespill_X2", unit: "m" }, OWN, DYING],
  },
  moment: {
    tex: String.raw`\begin{aligned}
      a(t) &= -\frac{\Gamma}{\omega_1}\int_0^t \ddot x(s)\,e^{-\gamma(t-s)} \\
      &\quad \cdot \sin\big(\omega_1(t-s)\big)\,ds \\
      \omega_1^2 &= \omega^2 - \gamma^2
    \end{aligned}`,
    symbols: [
      { tex: "a", key: "coffeespill_a", unit: "m" },
      SHARE,
      { tex: "x", key: "coffeespill_x", unit: "m" },
      { tex: "t", key: "coffeespill_t", unit: "s" },
      { tex: "s", key: "coffeespill_s", unit: "s" },
      DYING,
      { tex: String.raw`\omega_1`, key: "coffeespill_omega1", unit: "rad/s" },
      OWN,
    ],
  },
});
