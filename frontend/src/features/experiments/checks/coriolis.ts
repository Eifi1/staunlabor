import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./coriolis.json";
import { INERTIA, MASS, TIME } from "./symbols";

const MISS: CheckSymbol = { tex: String.raw`\Delta`, key: "miss", unit: "°" };
const SPIN: CheckSymbol = { tex: String.raw`\Omega`, key: "platform_rate", unit: "rad/s" };
const THROW: CheckSymbol = { tex: "u", key: "throw", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  at_rest: {
    tex: String.raw`\Delta = 2\,\alpha`,
    symbols: [MISS, { tex: String.raw`\alpha`, key: "aim", unit: "°" }],
  },
  straight_puck: {
    tex: String.raw`\Delta = -\left(2\delta + \Omega\,t\right), \qquad \tan\delta = \frac{\Omega R}{u}, \qquad t = \frac{2R\cos\delta}{\sqrt{u^2 + \Omega^2 R^2}}`,
    symbols: [
      MISS,
      { tex: String.raw`\delta`, key: "lean", unit: "°" },
      SPIN,
      { tex: "t", key: "flight", unit: "s" },
      { tex: "R", key: "platform_radius", unit: "m" },
      THROW,
    ],
  },
  coriolis_push: {
    tex: String.raw`\vec a' = 2\,\vec v' \times \vec\Omega + \left(\vec\Omega \times \vec r'\right) \times \vec\Omega, \qquad a'_\perp = 2\,\Omega\,u`,
    symbols: [
      { tex: String.raw`\vec a', \vec v', \vec r'`, key: "primed" },
      { tex: String.raw`\vec\Omega`, key: "platform_rate", unit: "rad/s" },
      { tex: String.raw`a'_\perp`, key: "a_across", unit: "m/s²" },
      THROW,
    ],
  },
  ball_turn: {
    tex: String.raw`\frac{d\vec v}{dt} = \frac{\Omega}{1 + m r^2 / I}\;\hat n \times \vec v, \qquad \omega_v = \frac{\Omega}{1 + m r^2 / I} = \tfrac{2}{7}\,\Omega`,
    symbols: [
      { tex: String.raw`\vec v`, key: "v", unit: "m/s" },
      TIME,
      { tex: String.raw`\Omega`, key: "platform_rate", unit: "°/s" },
      MASS,
      { tex: "r", key: "r", unit: "m" },
      INERTIA,
      { tex: String.raw`\hat n`, key: "n_up" },
      { tex: String.raw`\omega_v`, key: "heading_rate", unit: "°/s" },
    ],
  },
  spiral: {
    tex: String.raw`t = \frac{2R\,u\cos\alpha}{|\vec v_0|^2}, \qquad |\vec v_0|^2 = u^2 - 2u\,\Omega R\sin\alpha + \Omega^2 R^2, \qquad N = \frac{\Omega\,t}{2\pi}`,
    symbols: [
      { tex: "t", key: "flight", unit: "s" },
      { tex: "R", key: "platform_radius", unit: "m" },
      THROW,
      { tex: String.raw`\alpha`, key: "aim", unit: "°" },
      { tex: String.raw`|\vec v_0|`, key: "speed_outside", unit: "m/s" },
      SPIN,
      { tex: "N", key: "platform_turns" },
    ],
  },
});
