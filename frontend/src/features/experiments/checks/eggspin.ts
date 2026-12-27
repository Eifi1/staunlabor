import { exhibitChecks } from "../check-types";
import cases from "./eggspin.json";

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`\frac{\omega_\mathrm{f}}{\omega_\mathrm{i}} \approx \frac12 \quad (t = 0.16\ \text{s})`,
    symbols: [
      { tex: String.raw`\omega_\mathrm{f}`, key: "eggspin_wf", unit: "rad/s" },
      { tex: String.raw`\omega_\mathrm{i}`, key: "eggspin_wi", unit: "rad/s" },
      { tex: "t", key: "eggspin_t", unit: "s" },
    ],
  },
  layer: {
    tex: String.raw`\begin{aligned} \frac{\delta}{R} &= \frac{\sqrt{\nu t}}{R}, \quad \nu = \frac{\eta}{\rho} \\ \eta &= 0.23\ \text{Pa}\cdot\text{s}, \quad t = 0.1\ \text{s} \end{aligned}`,
    symbols: [
      { tex: String.raw`\delta`, key: "eggspin_delta", unit: "m" },
      { tex: "R", key: "eggspin_R", unit: "m" },
      { tex: String.raw`\nu`, key: "eggspin_nu", unit: "m²/s" },
      { tex: String.raw`\eta`, key: "eggspin_eta", unit: "Pa·s" },
      { tex: String.raw`\rho`, key: "eggspin_rho", unit: "kg/m³" },
      { tex: "t", key: "eggspin_t", unit: "s" },
    ],
  },
  energy: {
    tex: String.raw`K = \frac{4\pi}{15}\,\rho\,R^5\,\omega_\mathrm{i}^2`,
    symbols: [
      { tex: "K", key: "eggspin_K", unit: "J" },
      { tex: String.raw`\rho`, key: "eggspin_rho", unit: "kg/m³" },
      { tex: "R", key: "eggspin_R", unit: "m" },
      { tex: String.raw`\omega_\mathrm{i}`, key: "eggspin_wi", unit: "rad/s" },
    ],
  },
  spun: {
    tex: String.raw`\begin{gathered} 1 - \sum_{n=1}^{5} \frac{10}{x_n^2}\,e^{-x_n^2\,\nu t/R^2} \\ t = 1\ \text{s} \end{gathered}`,
    symbols: [
      { tex: "x_n", key: "eggspin_xn" },
      { tex: String.raw`\nu`, key: "eggspin_nu", unit: "m²/s" },
      { tex: "t", key: "eggspin_tv", unit: "s" },
      { tex: "R", key: "eggspin_R", unit: "m" },
    ],
  },
  back: {
    tex: String.raw`\begin{gathered} \omega_\mathrm{f} = \omega_\mathrm{i}\,\frac{S(1\ \text{s}) - S(4\ \text{s})}{1 + I_\mathrm{s}/I_\mathrm{l}} \\ S(t) = \sum_{n=1}^{5} \frac{10}{x_n^2}\,e^{-x_n^2\,\nu t/R^2} \\ \frac{I_\mathrm{s}}{I_\mathrm{l}} = \frac{\tfrac23 \cdot 0.105}{\tfrac25 \cdot 0.895} \end{gathered}`,
    symbols: [
      { tex: String.raw`\omega_\mathrm{f}`, key: "eggspin_wf", unit: "rad/s" },
      { tex: String.raw`\omega_\mathrm{i}`, key: "eggspin_wi", unit: "rad/s" },
      { tex: "S", key: "eggspin_S" },
      { tex: "x_n", key: "eggspin_xn" },
      { tex: String.raw`\nu`, key: "eggspin_nu", unit: "m²/s" },
      { tex: "R", key: "eggspin_R", unit: "m" },
      { tex: String.raw`I_\mathrm{s}`, key: "eggspin_Is", unit: "kg·m²" },
      { tex: String.raw`I_\mathrm{l}`, key: "eggspin_Il", unit: "kg·m²" },
    ],
  },
  fade: {
    tex: String.raw`T = \frac{R^2}{x_1^2\,\nu}, \quad x_1 = 4.493409`,
    symbols: [
      { tex: "T", key: "eggspin_T", unit: "s" },
      { tex: "R", key: "eggspin_R", unit: "m" },
      { tex: "x_1", key: "eggspin_xn" },
      { tex: String.raw`\nu`, key: "eggspin_nu", unit: "m²/s" },
    ],
  },
});
