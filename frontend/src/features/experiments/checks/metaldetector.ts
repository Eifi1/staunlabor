import { exhibitChecks } from "../check-types";
import cases from "./metaldetector.json";

const MU0 = { tex: String.raw`\mu_0`, key: "metaldetector_mu0", unit: "N/A²" };
const FIELD = { tex: "B", key: "metaldetector_B", unit: "T" };
const RADIUS = { tex: "a", key: "metaldetector_a", unit: "m" };
const RESISTIVITY = { tex: String.raw`\varrho`, key: "metaldetector_rho", unit: "Ω·m" };
const COIL = { tex: "b", key: "metaldetector_b", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  disc: {
    tex: String.raw`\begin{gathered} \tau_1 = \frac{\mu_0\,a\,d}{2\pi\,\Lambda_1\,\varrho} \\[4pt] \Lambda_1 = 0.8768551 \end{gathered}`,
    symbols: [
      { tex: String.raw`\tau_1`, key: "metaldetector_tau", unit: "s" },
      MU0,
      RADIUS,
      { tex: "d", key: "metaldetector_d", unit: "m" },
      { tex: String.raw`\Lambda_1`, key: "metaldetector_Lambda" },
      RESISTIVITY,
    ],
  },
  ring: {
    tex: String.raw`\begin{gathered} \tau = \frac{L}{R} \qquad R = \frac{2\pi a\,\varrho}{s} \\[4pt] L = \mu_0 a\left(\ln\frac{8a}{\sqrt{s/\pi}} - 2 + \frac{1}{4}\right) \end{gathered}`,
    symbols: [
      { tex: String.raw`\tau`, key: "metaldetector_tau", unit: "s" },
      { tex: "L", key: "metaldetector_L", unit: "H" },
      { tex: "R", key: "metaldetector_R", unit: "Ω" },
      RADIUS,
      { tex: "s", key: "metaldetector_s", unit: "m²" },
      RESISTIVITY,
      MU0,
    ],
  },
  metal: {
    tex: String.raw`\frac{\tau_\text{A}}{\tau_\text{B}} = \frac{\varrho_\text{B}}{\varrho_\text{A}} = \frac{34}{2.0}`,
    symbols: [
      { tex: String.raw`\tau_\text{A}, \tau_\text{B}`, key: "metaldetector_taus", unit: "s" },
      { tex: String.raw`\varrho_\text{A}, \varrho_\text{B}`, key: "metaldetector_rhos", unit: "µΩ·cm" },
    ],
  },
  field: {
    tex: String.raw`B = \frac{\mu_0\,N\,I\,b^2}{2\,(z^2 + b^2)^{3/2}}`,
    symbols: [
      FIELD,
      MU0,
      { tex: "N", key: "metaldetector_N" },
      { tex: "I", key: "metaldetector_I", unit: "A" },
      COIL,
      { tex: "z", key: "metaldetector_z", unit: "m" },
    ],
  },
  moment: {
    tex: String.raw`m = \frac{8\,a^3}{3\,\mu_0}\,B`,
    symbols: [{ tex: "m", key: "metaldetector_m", unit: "A·m²" }, RADIUS, MU0, FIELD],
  },
  depth: {
    tex: String.raw`\frac{V_{20}}{V_{40}} = \left(\frac{0.4^2 + b^2}{0.2^2 + b^2}\right)^{3}`,
    symbols: [{ tex: String.raw`V_{20}, V_{40}`, key: "metaldetector_V2040", unit: "V" }, COIL],
  },
});
