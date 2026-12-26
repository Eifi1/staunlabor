import { exhibitChecks } from "../check-types";
import cases from "./stethoscope.json";

const LENGTH = { tex: "L", key: "stethoscope_L", unit: "m" };
const DAMPING = { tex: String.raw`\alpha`, key: "stethoscope_alpha", unit: "1/m" };
const TENSION = { tex: "T", key: "stethoscope_T", unit: "N/m" };

export const CHECKS = exhibitChecks(cases, {
  spring: {
    tex: String.raw`C = \frac{V}{\gamma P} = \frac{16.0\ \text{ml}}{1.4 \cdot 101.3\ \text{kPa}}`,
    symbols: [
      { tex: "C", key: "stethoscope_C", unit: "ml/kPa" },
      { tex: "V", key: "stethoscope_V", unit: "ml" },
      { tex: String.raw`\gamma`, key: "stethoscope_gamma" },
      { tex: "P", key: "stethoscope_P", unit: "kPa" },
    ],
  },
  skin: {
    tex: String.raw`f_0 = \frac{2.40483}{2\pi a}\,\sqrt{\frac{T}{\sigma}}`,
    symbols: [
      { tex: "f_0", key: "stethoscope_f0", unit: "Hz" },
      { tex: "a", key: "stethoscope_a", unit: "m" },
      TENSION,
      { tex: String.raw`\sigma`, key: "stethoscope_sigma", unit: "kg/m²" },
    ],
  },
  wall: {
    tex: String.raw`\begin{aligned} D &= 8.686\,\alpha L \\[2pt] \alpha &= \frac{2}{d\,c}\sqrt{\pi f \nu}\left(1 + \frac{0.4}{\sqrt{0.72}}\right) \end{aligned}`,
    symbols: [
      { tex: "D", key: "stethoscope_D", unit: "dB" },
      DAMPING,
      LENGTH,
      { tex: "d", key: "stethoscope_d", unit: "m" },
      { tex: "c", key: "stethoscope_c", unit: "m/s" },
      { tex: "f", key: "stethoscope_f", unit: "Hz" },
      { tex: String.raw`\nu`, key: "stethoscope_nu", unit: "m²/s" },
    ],
  },
  open: {
    tex: String.raw`\begin{gathered} D = 20\,\lg\frac{\rho f U}{r\,p_0} \\[2pt] U = \frac{2\pi f\,C_s\,p_0}{\sqrt{(1 - x^2)^2 + x^2}} \\[2pt] x = f/f_0 \end{gathered}`,
    symbols: [
      { tex: "D", key: "stethoscope_level", unit: "dB" },
      { tex: String.raw`\rho`, key: "stethoscope_rho", unit: "kg/m³" },
      { tex: "f", key: "stethoscope_f", unit: "Hz" },
      { tex: "U", key: "stethoscope_U", unit: "m³/s" },
      { tex: "r", key: "stethoscope_r", unit: "m" },
      { tex: "p_0", key: "stethoscope_p0", unit: "Pa" },
      { tex: "C_s", key: "stethoscope_Cs", unit: "m³/Pa" },
      { tex: "f_0", key: "stethoscope_f0", unit: "Hz" },
    ],
  },
  quarter: {
    tex: String.raw`\begin{aligned} D &= -10\,\lg\bigl(\sinh^2 \alpha L \\ &\qquad + \cos^2 \beta L\bigr) \\[2pt] \beta &= \frac{2\pi f}{c} + \alpha \end{aligned}`,
    symbols: [
      { tex: "D", key: "stethoscope_along", unit: "dB" },
      DAMPING,
      LENGTH,
      { tex: String.raw`\beta`, key: "stethoscope_beta", unit: "1/m" },
      { tex: "f", key: "stethoscope_f", unit: "Hz" },
      { tex: "c", key: "stethoscope_c", unit: "m/s" },
    ],
  },
  springs: {
    tex: String.raw`\begin{gathered} D = -20\,\lg\left(1 + \frac{C}{C_s}\right) \\[2pt] C = \frac{V}{\rho c^2}, \quad C_s = \frac{\pi a^4}{8T} \end{gathered}`,
    symbols: [
      { tex: "D", key: "stethoscope_level", unit: "dB" },
      { tex: "C", key: "stethoscope_C", unit: "m³/Pa" },
      { tex: "C_s", key: "stethoscope_Cs", unit: "m³/Pa" },
      { tex: "V", key: "stethoscope_V", unit: "m³" },
      { tex: String.raw`\rho`, key: "stethoscope_rho", unit: "kg/m³" },
      { tex: "c", key: "stethoscope_c", unit: "m/s" },
      { tex: "a", key: "stethoscope_a", unit: "m" },
      TENSION,
    ],
  },
});
