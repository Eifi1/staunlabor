import { exhibitChecks } from "../check-types";
import cases from "./escapement.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  power: {
    tex: String.raw`P = \frac{m\,g\,h}{t}, \qquad m = 12\ \text{lb}, \quad h = 5\ \text{ft}, \quad t = 8\ \text{d}`,
    symbols: [
      { tex: "P", key: "escapement_P", unit: "W" },
      { tex: "m", key: "escapement_m", unit: "kg" },
      { tex: "h", key: "escapement_h", unit: "m" },
      { tex: "t", key: "escapement_t", unit: "s" },
      G,
    ],
  },
  decay: {
    tex: String.raw`Q = \pi\,N_{1/e}`,
    symbols: [
      { tex: "Q", key: "escapement_Q" },
      { tex: String.raw`N_{1/e}`, key: "escapement_N" },
    ],
  },
  circular: {
    tex: String.raw`D = 86\,400\left(\frac{T_0}{T} - 1\right), \qquad T = T_0\left(1 + \frac{\lambda^2}{16} + \frac{11\,\lambda^4}{3072}\right)`,
    symbols: [
      { tex: "D", key: "escapement_D", unit: "s/d" },
      { tex: "T, T_0", key: "escapement_T", unit: "s" },
      { tex: String.raw`\lambda`, key: "escapement_lambda", unit: "rad" },
    ],
  },
  airy: {
    tex: String.raw`D = 86\,400\left(\frac{1}{1 + \lambda^2/16 + 11\lambda^4/3072} - 1\right), \qquad \lambda = \sqrt{\frac{e}{2\pi\varepsilon}}`,
    symbols: [
      { tex: "D", key: "escapement_D", unit: "s/d" },
      { tex: String.raw`\lambda`, key: "escapement_lambda", unit: "rad" },
      { tex: "e", key: "escapement_e" },
      { tex: String.raw`\varepsilon`, key: "escapement_eps" },
    ],
  },
  before: {
    tex: String.raw`\dot\psi - 1 = -\frac{e}{32\pi\varepsilon} - \varepsilon\tan\psi_1, \qquad \sin\psi_1 = \frac{\phi_1}{\lambda}, \quad \lambda = \sqrt{\frac{e}{2\pi\varepsilon}}`,
    symbols: [
      { tex: String.raw`\dot\psi`, key: "escapement_rate" },
      { tex: "e", key: "escapement_e" },
      { tex: String.raw`\varepsilon`, key: "escapement_eps" },
      { tex: String.raw`\psi_1`, key: "escapement_psi1", unit: "rad" },
      { tex: String.raw`\phi_1`, key: "escapement_phi1", unit: "rad" },
      { tex: String.raw`\lambda`, key: "escapement_lambda", unit: "rad" },
    ],
  },
  anchor: {
    tex: String.raw`\dot\psi - 1 = -\frac{\mu\,\phi_0}{8\pi\varepsilon} + \varepsilon\left(\frac{2\mu}{\pi\varepsilon\,\phi_0} - 1\right)^{1/2}`,
    symbols: [
      { tex: String.raw`\dot\psi`, key: "escapement_rate" },
      { tex: String.raw`\mu`, key: "escapement_mu" },
      { tex: String.raw`\phi_0`, key: "escapement_phi0", unit: "rad" },
      { tex: String.raw`\varepsilon`, key: "escapement_eps" },
    ],
  },
});
