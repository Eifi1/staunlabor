import { exhibitChecks } from "../check-types";
import cases from "./stepvoltage.json";

export const CHECKS = exhibitChecks(cases, {
  potential: {
    tex: String.raw`V = \frac{\varrho\,I}{2\pi\,d}`,
    symbols: [
      { tex: "V", key: "stepvoltage_V", unit: "V" },
      { tex: String.raw`\varrho`, key: "stepvoltage_rho", unit: "Ωm" },
      { tex: "I", key: "stepvoltage_I", unit: "A" },
      { tex: "d", key: "stepvoltage_d", unit: "m" },
    ],
  },
  circle: {
    tex: String.raw`\begin{gathered} r_1 = r_2 \\ U = V(r_1) - V(r_2) = 0 \end{gathered}`,
    symbols: [
      { tex: "r_1, r_2", key: "stepvoltage_r", unit: "m" },
      { tex: "U", key: "stepvoltage_U", unit: "V" },
      { tex: "V", key: "stepvoltage_V", unit: "V" },
    ],
  },
  stride: {
    tex: String.raw`U = \frac{\varrho\,I}{2\pi} \left(\frac{1}{r_1} - \frac{1}{r_2}\right)`,
    symbols: [
      { tex: "U", key: "stepvoltage_U", unit: "V" },
      { tex: String.raw`\varrho`, key: "stepvoltage_rho", unit: "Ωm" },
      { tex: "I", key: "stepvoltage_I", unit: "A" },
      { tex: "r_1, r_2", key: "stepvoltage_r", unit: "m" },
    ],
  },
  cow: {
    tex: String.raw`\begin{gathered} U = \frac{\varrho\,I}{2\pi} \left(\frac{1}{r_1} - \frac{1}{r_2}\right) \\ r_{1,2} = d \mp \tfrac{s}{2} \end{gathered}`,
    symbols: [
      { tex: "U", key: "stepvoltage_U", unit: "V" },
      { tex: String.raw`\varrho`, key: "stepvoltage_rho", unit: "Ωm" },
      { tex: "I", key: "stepvoltage_I", unit: "A" },
      { tex: "r_1, r_2", key: "stepvoltage_r", unit: "m" },
      { tex: "d", key: "stepvoltage_d", unit: "m" },
      { tex: "s", key: "stepvoltage_s", unit: "m" },
    ],
  },
  rock: {
    tex: String.raw`U = \frac{\varrho\,I}{2\pi} \left(\frac{1}{r_1} - \frac{1}{r_2}\right)`,
    symbols: [
      { tex: "U", key: "stepvoltage_U", unit: "V" },
      { tex: String.raw`\varrho`, key: "stepvoltage_rho", unit: "Ωm" },
      { tex: "I", key: "stepvoltage_I", unit: "A" },
      { tex: "r_1, r_2", key: "stepvoltage_r", unit: "m" },
    ],
  },
  slant: {
    tex: String.raw`\begin{gathered} U = \int E\,\cos\beta\;\mathrm{d}x \\ E = \frac{\varrho\,I}{2\pi\,r^2} \end{gathered}`,
    symbols: [
      { tex: "U", key: "stepvoltage_U", unit: "V" },
      { tex: "E", key: "stepvoltage_E", unit: "V/m" },
      { tex: String.raw`\beta`, key: "stepvoltage_beta", unit: "°" },
      { tex: "x", key: "stepvoltage_x", unit: "m" },
      { tex: String.raw`\varrho`, key: "stepvoltage_rho", unit: "Ωm" },
      { tex: "I", key: "stepvoltage_I", unit: "A" },
      { tex: "r", key: "stepvoltage_rr", unit: "m" },
    ],
  },
});
