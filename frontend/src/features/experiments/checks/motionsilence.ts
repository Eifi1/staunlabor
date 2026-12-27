import { exhibitChecks } from "../check-types";
import cases from "./motionsilence.json";

const THRESHOLD = { tex: "v_s", key: "motionsilence_vs", unit: "°/s" } as const;
const SPACING = { tex: String.raw`\Delta x`, key: "motionsilence_dx", unit: "rad" } as const;

export const CHECKS = exhibitChecks(cases, {
  example: {
    tex: String.raw`\begin{aligned} w_s &= 6.42^\circ \cdot \frac{\pi\, v_s}{180^\circ} \\ &= 14.57\,^\circ/\mathrm{s} \end{aligned}`,
    symbols: [{ tex: "w_s", key: "motionsilence_ws", unit: "°/s" }, THRESHOLD],
  },
  fifteen: {
    tex: String.raw`v_s\!\left(\Delta x = \tfrac{2\pi}{15}\right) = 165.0\,^\circ/\mathrm{s}`,
    symbols: [THRESHOLD, SPACING],
  },
  seat: {
    tex: String.raw`\begin{aligned} \frac{d}{B} &= \frac{57\ \mathrm{cm}}{B}, \\ B &= \frac{2 \cdot 242}{38}\ \mathrm{cm} \end{aligned}`,
    symbols: [
      { tex: "d", key: "motionsilence_d", unit: "cm" },
      { tex: "B", key: "motionsilence_B", unit: "cm" },
    ],
  },
  index: {
    tex: String.raw`\begin{aligned} k &= \frac{v}{v_s}, \\ v_s &= \Delta x\, e^{\alpha\,\Delta x + \beta}\, f^{\,a} \end{aligned}`,
    symbols: [
      { tex: "k", key: "motionsilence_k" },
      { tex: "v", key: "motionsilence_v", unit: "°/s" },
      THRESHOLD,
      SPACING,
      { tex: "f", key: "motionsilence_f", unit: "Hz" },
      { tex: String.raw`\alpha,\ \beta,\ a`, key: "motionsilence_abc" },
    ],
  },
  next_dot: {
    tex: String.raw`\Delta t = \frac{360^\circ / N}{v} = \frac{15^\circ}{180\,^\circ/\mathrm{s}}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "motionsilence_dt", unit: "s" },
      { tex: "N", key: "motionsilence_N" },
      { tex: "v", key: "motionsilence_v", unit: "°/s" },
    ],
  },
  quicker: {
    tex: String.raw`\frac{v_s(T = 2\ \mathrm{s})}{v_s(T = 12\ \mathrm{s})} = 6^{\,0.2725}`,
    symbols: [THRESHOLD, { tex: "T", key: "motionsilence_T", unit: "s" }],
  },
});
