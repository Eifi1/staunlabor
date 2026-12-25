import { exhibitChecks } from "../check-types";
import cases from "./pulfrich.json";
import { G, LENGTH } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  clockwise: {
    tex: String.raw`S = \operatorname{sgn} \tfrac{1}{2} \oint \left( x\,\mathrm{d}z - z\,\mathrm{d}x \right) = -1`,
    symbols: [
      { tex: "S", key: "pulfrich_S" },
      { tex: "x", key: "pulfrich_x", unit: "m" },
      { tex: "z", key: "pulfrich_z", unit: "m" },
    ],
  },
  anticlockwise: {
    tex: String.raw`S = \operatorname{sgn} \tfrac{1}{2} \oint \left( x\,\mathrm{d}z - z\,\mathrm{d}x \right) = +1`,
    symbols: [
      { tex: "S", key: "pulfrich_S" },
      { tex: "x", key: "pulfrich_x", unit: "m" },
      { tex: "z", key: "pulfrich_z", unit: "m" },
    ],
  },
  delay: {
    tex: String.raw`\frac{I}{I_0} = 10^{-d} = \frac{1}{10} \ \Rightarrow\ d = 1, \qquad \Delta t = 15\ \mathrm{ms} \cdot d = 15\ \mathrm{ms}`,
    symbols: [
      { tex: String.raw`I/I_0`, key: "pulfrich_light" },
      { tex: "d", key: "pulfrich_d" },
      { tex: String.raw`\Delta t`, key: "pulfrich_dt", unit: "ms" },
    ],
  },
  middle: {
    tex: String.raw`s = \frac{\begin{vmatrix} b & -(x_R - \frac{b}{2}) \\ 0 & -D \end{vmatrix}}{\begin{vmatrix} x_L + \frac{b}{2} & -(x_R - \frac{b}{2}) \\ D & -D \end{vmatrix}}, \quad z = s\,D, \quad x_L = A \sin(-\omega\,\Delta t), \ x_R = 0, \ \omega = \sqrt{g/L}`,
    symbols: [
      { tex: "s", key: "pulfrich_s" },
      { tex: "b", key: "pulfrich_b", unit: "m" },
      { tex: "x_L, x_R", key: "pulfrich_xlr", unit: "m" },
      { tex: "D", key: "pulfrich_D", unit: "m" },
      { tex: "z", key: "pulfrich_z", unit: "m" },
      { tex: "A", key: "pulfrich_A", unit: "m" },
      { tex: String.raw`\omega`, key: "pulfrich_omega", unit: "1/s" },
      { tex: String.raw`\Delta t`, key: "pulfrich_dt", unit: "s" },
      G,
      LENGTH,
    ],
  },
  small_delay: {
    tex: String.raw`\frac{z_{\max} - z_{\min}}{2} \approx \frac{D\,v\,\Delta t}{b}, \qquad v = A\sqrt{g/L}`,
    symbols: [
      { tex: "z", key: "pulfrich_z", unit: "m" },
      { tex: "D", key: "pulfrich_D", unit: "m" },
      { tex: "v", key: "pulfrich_v", unit: "m/s" },
      { tex: String.raw`\Delta t`, key: "pulfrich_dt", unit: "s" },
      { tex: "b", key: "pulfrich_b", unit: "m" },
      { tex: "A", key: "pulfrich_A", unit: "m" },
      G,
      LENGTH,
    ],
  },
  ends: {
    tex: String.raw`t = \frac{T}{4} + \frac{\Delta t}{2}: \quad x(t) = x(t - \Delta t), \qquad T = 2\pi\sqrt{L/g}`,
    symbols: [
      { tex: "x", key: "pulfrich_x", unit: "m" },
      { tex: "t", key: "pulfrich_t", unit: "s" },
      { tex: String.raw`\Delta t`, key: "pulfrich_dt", unit: "s" },
      { tex: "T", key: "pulfrich_T", unit: "s" },
      LENGTH,
      G,
    ],
  },
});
