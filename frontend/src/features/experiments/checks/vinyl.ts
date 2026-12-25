import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./vinyl.json";

const FREQ: CheckSymbol = { tex: "f", key: "vinyl_f", unit: "Hz" };
const SPEED: CheckSymbol = { tex: "v", key: "vinyl_v", unit: "m/s" };

/** The recording curve against 1000 Hz, at one pitch. */
const curve = (hz: string) => ({
  tex: String.raw`\begin{aligned}
    G &= 20\,\lg\frac{H(f)}{H(1000\ \text{Hz})} \\
    H &= \sqrt{\frac{(1 + \omega^2 T_1^2)(1 + \omega^2 T_3^2)}{1 + \omega^2 T_2^2}} \\
    f &= ${hz}\ \text{Hz}
  \end{aligned}`,
  symbols: [
    { tex: "G", key: "vinyl_G", unit: "dB" },
    { tex: "H", key: "vinyl_H" },
    FREQ,
    { tex: String.raw`\omega`, key: "vinyl_omega", unit: "1/s" },
    { tex: "T_1", key: "vinyl_T1", unit: "s" },
    { tex: "T_2", key: "vinyl_T2", unit: "s" },
    { tex: "T_3", key: "vinyl_T3", unit: "s" },
  ],
});

export const CHECKS = exhibitChecks(cases, {
  rim: {
    tex: String.raw`\lambda = \frac{2\pi\,R\,n}{f}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "vinyl_lambda", unit: "m" },
      { tex: "R", key: "vinyl_R", unit: "m" },
      { tex: "n", key: "vinyl_n", unit: "1/s" },
      FREQ,
    ],
  },
  treble: curve("10000"),
  bass: curve("100"),
  both: {
    tex: String.raw`v_x = \frac{v_L + v_R}{\sqrt2}`,
    symbols: [
      { tex: "v_x", key: "vinyl_vx", unit: "m/s" },
      { tex: "v_L", key: "vinyl_vL", unit: "m/s" },
      { tex: "v_R", key: "vinyl_vR", unit: "m/s" },
    ],
  },
  side: {
    tex: String.raw`\ell = \frac{u_a + u_i}{2}\,t`,
    symbols: [
      { tex: String.raw`\ell`, key: "vinyl_l", unit: "m" },
      { tex: "u_a", key: "vinyl_ua", unit: "m/s" },
      { tex: "u_i", key: "vinyl_ui", unit: "m/s" },
      { tex: "t", key: "vinyl_t", unit: "s" },
    ],
  },
  highest: {
    tex: String.raw`f = \frac{u^2}{2\pi\,v\,r}`,
    symbols: [FREQ, { tex: "u", key: "vinyl_u", unit: "m/s" }, SPEED, { tex: "r", key: "vinyl_tip", unit: "m" }],
  },
});
