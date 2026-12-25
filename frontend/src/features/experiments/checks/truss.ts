import { exhibitChecks } from "../check-types";
import cases from "./truss.json";

export const CHECKS = exhibitChecks(cases, {
  count: {
    tex: String.raw`b = 2j - 3 = 2 \cdot 9 - 3 = 15`,
    symbols: [
      { tex: "b", key: "truss_b" },
      { tex: "j", key: "truss_j" },
    ],
  },
  joint: {
    tex: String.raw`N \sin 60^\circ + R = 0, \qquad R = 30\ \text{kN}`,
    symbols: [
      { tex: "N", key: "truss_N", unit: "kN" },
      { tex: "R", key: "truss_R", unit: "kN" },
    ],
  },
  pratt: {
    tex: String.raw`\begin{gathered} N \sin 45^\circ = R - W_1 \\ R = 250\ \text{kN}, \quad W_1 = 100\ \text{kN} \end{gathered}`,
    symbols: [
      { tex: "N", key: "truss_N", unit: "kN" },
      { tex: "R", key: "truss_R", unit: "kN" },
      { tex: "W_1", key: "truss_W1", unit: "kN" },
    ],
  },
  howe: {
    tex: String.raw`\begin{gathered} N \sin 45^\circ = -(R - W_1) \\ R = 250\ \text{kN}, \quad W_1 = 100\ \text{kN} \end{gathered}`,
    symbols: [
      { tex: "N", key: "truss_N", unit: "kN" },
      { tex: "R", key: "truss_R", unit: "kN" },
      { tex: "W_1", key: "truss_W1", unit: "kN" },
    ],
  },
  chord: {
    tex: String.raw`N = \frac{W\,L}{4\,h} = \frac{100 \cdot 30}{4 \cdot 5} = 150\ \text{kN}`,
    symbols: [
      { tex: "N", key: "truss_push", unit: "kN" },
      { tex: "W", key: "truss_W", unit: "kN" },
      { tex: "L", key: "truss_span", unit: "m" },
      { tex: "h", key: "truss_h", unit: "m" },
    ],
  },
  euler: {
    tex: String.raw`W = \frac{1}{1.5}\,\frac{\pi^2 E I}{\ell^2}, \qquad I = \frac{\pi r^4}{4}`,
    symbols: [
      { tex: "W", key: "truss_Wbreak", unit: "kN" },
      { tex: "E", key: "truss_E", unit: "Pa" },
      { tex: "I", key: "truss_I", unit: "m⁴" },
      { tex: String.raw`\ell`, key: "truss_ell", unit: "m" },
      { tex: "r", key: "truss_r", unit: "m" },
    ],
  },
});
