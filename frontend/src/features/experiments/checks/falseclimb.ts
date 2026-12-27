import { exhibitChecks } from "../check-types";
import cases from "./falseclimb.json";

const A = { tex: "a", key: "falseclimb_a", unit: "m/s²" };
const G = { tex: "g", key: "falseclimb_g", unit: "m/s²" };
const PSI = { tex: String.raw`\psi`, key: "falseclimb_psi", unit: "°" };
const THETA = { tex: String.raw`\theta`, key: "falseclimb_theta", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  centrifuge: {
    tex: String.raw`\psi = \arctan\frac{a}{g}, \quad a = 4.1\ \text{m/s}^2`,
    symbols: [PSI, A, G],
  },
  half_g: {
    tex: String.raw`\psi = \arctan\frac{a}{g}, \quad a = 0.5\,g`,
    symbols: [PSI, A, G],
  },
  climb: {
    tex: String.raw`\begin{gathered} \psi = \theta + \arctan\frac{a\cos\theta}{g + a\sin\theta} \\ a = 2\ \text{m/s}^2, \quad \theta = 10^\circ \end{gathered}`,
    symbols: [PSI, THETA, A, G],
  },
  strength: {
    tex: String.raw`\begin{gathered} \frac{f}{g} = \sqrt{1 + 2\,\frac{a}{g}\sin\theta + \frac{a^2}{g^2}} \\ a = 2\ \text{m/s}^2, \quad \theta = 10^\circ \end{gathered}`,
    symbols: [{ tex: "f", key: "falseclimb_f", unit: "m/s²" }, A, G, THETA],
  },
  delay: {
    tex: String.raw`\begin{gathered} \lambda(\tau) = \left(1 - \frac{1}{e}\right)\arctan\frac{a}{g} \\ a = 2\ \text{m/s}^2, \quad \tau = 2\ \text{s} \end{gathered}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "falseclimb_lambda", unit: "°" },
      { tex: String.raw`\tau`, key: "falseclimb_tau", unit: "s" },
      A,
      G,
    ],
  },
  dive: {
    tex: String.raw`\begin{gathered} \psi = \arctan\frac{s}{g\cos\theta} \\ s = a + g\sin\theta = 2\ \text{m/s}^2 \\ \theta = -10^\circ \end{gathered}`,
    symbols: [PSI, { tex: "s", key: "falseclimb_s", unit: "m/s²" }, A, G, THETA],
  },
});
