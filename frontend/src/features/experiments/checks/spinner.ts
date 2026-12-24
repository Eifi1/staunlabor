import { exhibitChecks } from "../check-types";
import cases from "./spinner.json";

export const CHECKS = exhibitChecks(cases, {
  longer: {
    tex: String.raw`t_\mathrm{17} - t_\mathrm{101} \approx 40\,\mathrm{s}`,
    symbols: [{ tex: String.raw`t_\mathrm{17},\ t_\mathrm{101}`, key: "spinner_t17", unit: "s" }],
  },
  turned: {
    tex: String.raw`N = \frac{3050}{2\pi}`,
    symbols: [{ tex: "N", key: "spinner_N" }],
  },
  inertia: {
    tex: String.raw`\begin{gathered} I = 3\left(\tfrac12\,m\,r^2 + m\,d^2\right) \\ {} + \tfrac12\,m_\mathrm{K}\,d^2 \end{gathered}`,
    symbols: [
      { tex: "I", key: "spinner_I", unit: "g cm²" },
      { tex: "m", key: "spinner_m", unit: "g" },
      { tex: "r", key: "spinner_r", unit: "cm" },
      { tex: "d", key: "spinner_d", unit: "cm" },
      { tex: String.raw`m_\mathrm{K}`, key: "spinner_mK", unit: "g" },
    ],
  },
  energy: {
    tex: String.raw`E = \tfrac12\,I\,\omega_0^2`,
    symbols: [
      { tex: "E", key: "spinner_E", unit: "J" },
      { tex: "I", key: "spinner_I", unit: "kg m²" },
      { tex: String.raw`\omega_0`, key: "spinner_w0", unit: "rad/s" },
    ],
  },
  hand: {
    tex: String.raw`M = I\,\omega_0\,\frac{\pi}{T}`,
    symbols: [
      { tex: "M", key: "spinner_M", unit: "N m" },
      { tex: "I", key: "spinner_I", unit: "kg m²" },
      { tex: String.raw`\omega_0`, key: "spinner_w0", unit: "rad/s" },
      { tex: "T", key: "spinner_T", unit: "s" },
    ],
  },
  bare: {
    tex: String.raw`t_\mathrm{s} = \frac{1}{b}\,\ln\!\left(1 + \frac{b\,\omega_0}{a}\right)`,
    symbols: [
      { tex: String.raw`t_\mathrm{s}`, key: "spinner_ts", unit: "s" },
      { tex: "a", key: "spinner_a", unit: "rad/s²" },
      { tex: "b", key: "spinner_b", unit: "1/s" },
      { tex: String.raw`\omega_0`, key: "spinner_w0", unit: "rad/s" },
    ],
  },
});
