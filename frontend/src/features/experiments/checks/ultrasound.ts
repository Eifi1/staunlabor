import { exhibitChecks } from "../check-types";
import cases from "./ultrasound.json";

export const CHECKS = exhibitChecks(cases, {
  step: {
    tex: String.raw`R = \left(\frac{Z_2 - Z_1}{Z_2 + Z_1}\right)^2`,
    symbols: [
      { tex: "R", key: "ultrasound_R" },
      { tex: "Z_1", key: "ultrasound_Z1", unit: "kg/(m²·s)" },
      { tex: "Z_2", key: "ultrasound_Z2", unit: "kg/(m²·s)" },
    ],
  },
  air: {
    tex: String.raw`R = \left(\frac{Z_2 - Z_1}{Z_2 + Z_1}\right)^2`,
    symbols: [
      { tex: "R", key: "ultrasound_R" },
      { tex: "Z_1", key: "ultrasound_Z1", unit: "kg/(m²·s)" },
      { tex: "Z_2", key: "ultrasound_Z2", unit: "kg/(m²·s)" },
    ],
  },
  clock: {
    tex: String.raw`t = \frac{2z}{c}`,
    symbols: [
      { tex: "t", key: "ultrasound_t", unit: "s" },
      { tex: "z", key: "ultrasound_z", unit: "m" },
      { tex: "c", key: "ultrasound_c", unit: "m/s" },
    ],
  },
  detail: {
    tex: String.raw`\Delta = \frac{N\,\lambda}{2}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "ultrasound_Delta", unit: "mm" },
      { tex: "N", key: "ultrasound_N" },
      { tex: String.raw`\lambda`, key: "ultrasound_lambda", unit: "mm" },
    ],
  },
  reach: {
    tex: String.raw`z = \frac{L}{2\,\alpha\,f}`,
    symbols: [
      { tex: "z", key: "ultrasound_z", unit: "cm" },
      { tex: "L", key: "ultrasound_L", unit: "dB" },
      { tex: String.raw`\alpha`, key: "ultrasound_alpha", unit: "dB/(cm·MHz)" },
      { tex: "f", key: "ultrasound_f", unit: "MHz" },
    ],
  },
  gap: {
    tex: String.raw`\begin{aligned} L &= -10\,\log_{10} \\ &\quad \left((1 - R_1)(1 - R_2)\right)^2 \end{aligned}`,
    symbols: [
      { tex: "L", key: "ultrasound_L", unit: "dB" },
      { tex: "R_1", key: "ultrasound_R1" },
      { tex: "R_2", key: "ultrasound_R2" },
    ],
  },
});
