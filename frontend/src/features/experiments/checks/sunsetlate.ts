import { exhibitChecks } from "../check-types";
import cases from "./sunsetlate.json";

export const CHECKS = exhibitChecks(cases, {
  depth: {
    tex: String.raw`-h_1 = 34' + 16' = 50'`,
    symbols: [{ tex: "h_1", key: "sunsetlate_h1", unit: "′" }],
  },
  flat: {
    tex: String.raw`\begin{aligned} R(0^\circ) - R(0.5^\circ) &= 34' - 29' \\ &= 5' \end{aligned}`,
    symbols: [{ tex: "R", key: "sunsetlate_R", unit: "′" }],
  },
  cold: {
    tex: String.raw`\begin{gathered} R_0 = \cot\frac{7.31}{4.4} \cdot \frac{283}{273 + T} \\ T = -20\ {}^\circ\text{C} \end{gathered}`,
    symbols: [
      { tex: "R_0", key: "sunsetlate_R0", unit: "′" },
      { tex: "T", key: "sunsetlate_T", unit: "°C" },
    ],
  },
  all_night: {
    tex: String.raw`\varphi = 65^\circ\,44'`,
    symbols: [{ tex: String.raw`\varphi`, key: "sunsetlate_phi", unit: "°" }],
  },
  equator: {
    tex: String.raw`\begin{gathered} \Delta t = \frac{R_0}{\omega} \\ R_0 = 34.48', \quad \omega = 15'/\text{min} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "sunsetlate_dt", unit: "min" },
      { tex: "R_0", key: "sunsetlate_R0", unit: "′" },
      { tex: String.raw`\omega`, key: "sunsetlate_omega", unit: "′/min" },
    ],
  },
  sixty: {
    tex: String.raw`\begin{gathered} \Delta t = 4 \cdot \bigl(H(h_1) - H(h_0)\bigr) \\ \cos H(h) = \frac{\sin h - \sin\varphi\,\sin\delta}{\cos\varphi\,\cos\delta} \\ h_0 = -16', \quad h_1 = -50.48' \\ \varphi = 60^\circ, \quad \delta = 23.44^\circ \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "sunsetlate_dt", unit: "min" },
      { tex: "H", key: "sunsetlate_H", unit: "°" },
      { tex: "h_0", key: "sunsetlate_h0", unit: "′" },
      { tex: "h_1", key: "sunsetlate_h1", unit: "′" },
      { tex: String.raw`\varphi`, key: "sunsetlate_phi", unit: "°" },
      { tex: String.raw`\delta`, key: "sunsetlate_delta", unit: "°" },
    ],
  },
});
