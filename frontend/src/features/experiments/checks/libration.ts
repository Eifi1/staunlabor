import { exhibitChecks } from "../check-types";
import cases from "./libration.json";

export const CHECKS = exhibitChecks(cases, {
  still: {
    tex: String.raw`\begin{aligned} \frac{A}{4\pi R^2} &= \frac12 + \frac{R_E - R_M}{2d} \\ &= \frac12 + \frac{6378.14 - 1737.4}{2 \cdot 384\,400} \end{aligned}`,
    symbols: [
      { tex: String.raw`A/4\pi R^2`, key: "libration_a" },
      { tex: "R_E", key: "libration_re", unit: "km" },
      { tex: "R_M", key: "libration_rm", unit: "km" },
      { tex: "d", key: "libration_d", unit: "km" },
    ],
  },
  ellipse: {
    tex: String.raw`\lambda = 2e = 2 \cdot 0.0549 = 6.29^\circ`,
    symbols: [
      { tex: String.raw`\lambda`, key: "libration_lambda", unit: "°" },
      { tex: "e", key: "libration_e" },
    ],
  },
  lunes: {
    tex: String.raw`\begin{gathered} \frac{A}{4\pi R^2} = 0.506 + 2 \cdot \frac{\theta}{360^\circ} \\ \theta = 6.29^\circ \end{gathered}`,
    symbols: [
      { tex: String.raw`A/4\pi R^2`, key: "libration_a" },
      { tex: String.raw`\theta`, key: "libration_theta", unit: "°" },
    ],
  },
  nod: {
    tex: String.raw`\beta = i + I = 5.145^\circ + 1.543^\circ`,
    symbols: [
      { tex: String.raw`\beta`, key: "libration_beta", unit: "°" },
      { tex: "i", key: "libration_i", unit: "°" },
      { tex: "I", key: "libration_tilt", unit: "°" },
    ],
  },
  shake: {
    tex: String.raw`\lambda = 7^\circ\,54' = 7.9^\circ`,
    symbols: [{ tex: String.raw`\lambda`, key: "libration_lambda", unit: "°" }],
  },
  seen: {
    tex: String.raw`\frac{A}{4\pi R^2} \approx 59\,\%`,
    symbols: [{ tex: String.raw`A/4\pi R^2`, key: "libration_a" }],
  },
});
