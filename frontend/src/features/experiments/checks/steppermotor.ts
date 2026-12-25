import { exhibitChecks } from "../check-types";
import cases from "./steppermotor.json";

export const CHECKS = exhibitChecks(cases, {
  turn: {
    tex: String.raw`\theta = N \cdot 1.8° = 200 \cdot 1.8°`,
    symbols: [
      { tex: String.raw`\theta`, key: "steppermotor_theta", unit: "°" },
      { tex: "N", key: "steppermotor_N" },
    ],
  },
  sixteenth: {
    tex: String.raw`d = \frac{z\,P}{200 \cdot 16} = \frac{20 \cdot 2\ \text{mm}}{3200}`,
    symbols: [
      { tex: "d", key: "steppermotor_d", unit: "mm" },
      { tex: "z", key: "steppermotor_z" },
      { tex: "P", key: "steppermotor_P", unit: "mm" },
    ],
  },
  beat: {
    tex: String.raw`\begin{gathered} f = \frac{1}{2\pi}\sqrt{\frac{p\,M_H}{J}}, \\[0.4em] p = 50, \quad M_H = 0.43\ \text{N·m} \end{gathered}`,
    symbols: [
      { tex: "f", key: "steppermotor_f", unit: "Hz" },
      { tex: "p", key: "steppermotor_p" },
      { tex: "M_H", key: "steppermotor_MH", unit: "N·m" },
      { tex: "J", key: "steppermotor_J", unit: "kg·m²" },
    ],
  },
  one_winding: {
    tex: String.raw`F_1 = \frac{M_H}{\sqrt{2}\;r} = \frac{0.43}{\sqrt{2} \cdot 0.00637}`,
    symbols: [
      { tex: "F_1", key: "steppermotor_F1", unit: "N" },
      { tex: "M_H", key: "steppermotor_MH", unit: "N·m" },
      { tex: "r", key: "steppermotor_r", unit: "m" },
    ],
  },
  third: {
    tex: String.raw`\begin{gathered} \delta = 0.2\ \text{mm} \cdot \frac{2}{\pi}\arcsin\frac{F_Z}{F_0}, \\[0.4em] \frac{F_Z}{F_0} = \frac{1}{2} \end{gathered}`,
    symbols: [
      { tex: String.raw`\delta`, key: "steppermotor_delta", unit: "mm" },
      { tex: "F_Z", key: "steppermotor_FZ", unit: "N" },
      { tex: "F_0", key: "steppermotor_F0", unit: "N" },
    ],
  },
  four: {
    tex: String.raw`n - q = 4`,
    symbols: [
      { tex: "n", key: "steppermotor_n" },
      { tex: "q", key: "steppermotor_q" },
    ],
  },
});
