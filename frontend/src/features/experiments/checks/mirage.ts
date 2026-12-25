import { exhibitChecks } from "../check-types";
import cases from "./mirage.json";

export const CHECKS = exhibitChecks(cases, {
  parallel: {
    tex: String.raw`y = a\,x^2, \qquad F = \left(0,\ \tfrac{1}{4a}\right) \;\Rightarrow\; \alpha = 0`,
    symbols: [
      { tex: "x, y", key: "mirage_xy", unit: "m" },
      { tex: "a", key: "mirage_a", unit: "1/m" },
      { tex: "F", key: "mirage_focus" },
      { tex: String.raw`\alpha`, key: "mirage_tilt", unit: "°" },
    ],
  },
  focus: {
    tex: String.raw`f = \frac{c^2}{16\,d}`,
    symbols: [
      { tex: "f", key: "mirage_f", unit: "m" },
      { tex: "c", key: "mirage_c", unit: "m" },
      { tex: "d", key: "mirage_depth", unit: "m" },
    ],
  },
  turned: {
    tex: String.raw`\begin{pmatrix} A & B \\ C & D \end{pmatrix} = S\,M\,S\,M\,S, \quad S = \begin{pmatrix} 1 & f \\ 0 & 1 \end{pmatrix}, \quad M = \begin{pmatrix} 1 & 0 \\ -\frac{2}{R} & 1 \end{pmatrix}, \quad R = 2f, \quad x' = A\,x`,
    symbols: [
      { tex: "A, B, C, D", key: "mirage_abcd" },
      { tex: "S", key: "mirage_drift" },
      { tex: "M", key: "mirage_mirror" },
      { tex: "R", key: "mirage_radius", unit: "m" },
      { tex: "f", key: "mirage_f", unit: "m" },
      { tex: "x", key: "mirage_x", unit: "m" },
      { tex: "x'", key: "mirage_x_image", unit: "m" },
    ],
  },
  lifted: {
    tex: String.raw`\frac{1}{d_o} + \frac{1}{d_i} = \frac{1}{f}, \qquad d_{o,1} = f + \ell, \qquad d_{o,2} = f + \ell - d_{i,1}, \qquad y' = d_{i,2}`,
    symbols: [
      { tex: "d_o", key: "mirage_do", unit: "m" },
      { tex: "d_i", key: "mirage_di", unit: "m" },
      { tex: "f", key: "mirage_f", unit: "m" },
      { tex: String.raw`\ell`, key: "mirage_lift", unit: "m" },
      { tex: "y'", key: "mirage_y_image", unit: "m" },
    ],
  },
});
