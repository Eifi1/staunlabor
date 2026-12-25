import { exhibitChecks } from "../check-types";
import cases from "./metronomes.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  lone: {
    tex: String.raw`\theta_{\max} = 2\,\theta_0`,
    symbols: [
      { tex: String.raw`\theta_{\max}`, key: "metronomes_amplitude", unit: "°" },
      { tex: String.raw`\theta_0`, key: "metronomes_theta0", unit: "rad" },
    ],
  },
  drift: {
    tex: String.raw`T = \frac{2\pi}{\omega\,\Delta\,\bigl(1 - \tfrac32\,\gamma\bigr)}, \qquad \gamma = \frac{\theta_0^2}{6}`,
    symbols: [
      { tex: "T", key: "metronomes_T_drift", unit: "s" },
      { tex: String.raw`\omega`, key: "metronomes_omega", unit: "1/s" },
      { tex: String.raw`\Delta`, key: "metronomes_delta" },
      { tex: String.raw`\gamma`, key: "metronomes_gamma" },
      { tex: String.raw`\theta_0`, key: "metronomes_theta0", unit: "rad" },
    ],
  },
  lag: {
    tex: String.raw`\psi^* = \arcsin\frac{\mu\,\Delta}{\beta\,(3\gamma + \beta)}, \qquad \beta = \frac{x_0\,\omega^2}{g}`,
    symbols: [
      { tex: String.raw`\psi^*`, key: "metronomes_psi", unit: "°" },
      { tex: String.raw`\mu`, key: "metronomes_mu" },
      { tex: String.raw`\Delta`, key: "metronomes_delta" },
      { tex: String.raw`\beta`, key: "metronomes_beta" },
      { tex: String.raw`\gamma`, key: "metronomes_gamma" },
      { tex: "x_0", key: "metronomes_x0", unit: "m" },
      { tex: String.raw`\omega`, key: "metronomes_omega", unit: "1/s" },
      G,
    ],
  },
  inphase: {
    tex: String.raw`\psi \to 0`,
    symbols: [{ tex: String.raw`\psi`, key: "metronomes_psi", unit: "°" }],
  },
  five: {
    tex: String.raw`R\,e^{i\psi} = \frac{1}{N}\sum_{j=1}^{N} e^{i\varphi_j} \;\to\; 1`,
    symbols: [
      { tex: "R", key: "metronomes_R" },
      { tex: String.raw`\varphi_j`, key: "metronomes_phi", unit: "rad" },
      { tex: "N", key: "metronomes_N" },
    ],
  },
});
