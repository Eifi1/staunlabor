import { exhibitChecks } from "../check-types";
import cases from "./trapezoid.json";

export const CHECKS = exhibitChecks(cases, {
  farthest: {
    tex: String.raw`\frac{y_1}{y_2} = \frac{f\,h_1/(D + w/2)}{f\,h_2/(D - w/2)}`,
    symbols: [
      { tex: "y_1, y_2", key: "trapezoid_y12", unit: "m" },
      { tex: "f", key: "trapezoid_f", unit: "m" },
      { tex: "h_1", key: "trapezoid_h1", unit: "m" },
      { tex: "h_2", key: "trapezoid_h2", unit: "m" },
      { tex: "D", key: "trapezoid_D", unit: "m" },
      { tex: "w", key: "trapezoid_w", unit: "m" },
    ],
  },
  slant: {
    tex: String.raw`\begin{gathered} \tan\gamma = \frac{z_2' - z_1}{x_1 - x_2'}, \\ (x_1, z_1) = \left(\tfrac{w}{2}, D\right), \\ (x_2', z_2') = \tfrac{h_1}{h_2}\left(-\tfrac{w}{2}, D\right) \end{gathered}`,
    symbols: [
      { tex: String.raw`\gamma`, key: "trapezoid_gamma", unit: "°" },
      { tex: "x_1, z_1", key: "trapezoid_x1z1", unit: "m" },
      { tex: "x_2', z_2'", key: "trapezoid_x2z2", unit: "m" },
      { tex: "w", key: "trapezoid_w", unit: "m" },
      { tex: "D", key: "trapezoid_D", unit: "m" },
      { tex: "h_1", key: "trapezoid_h1", unit: "m" },
      { tex: "h_2", key: "trapezoid_h2", unit: "m" },
    ],
  },
  oscillates: {
    tex: String.raw`N = \frac{1}{360^\circ} \oint \mathrm{d}\beta = 0`,
    symbols: [
      { tex: "N", key: "trapezoid_N" },
      { tex: String.raw`\beta`, key: "trapezoid_beta", unit: "°" },
    ],
  },
  swing: {
    tex: String.raw`\begin{gathered} 2\beta_{\max} = 2\arcsin\frac{D_0}{D}, \\ D_0 = \frac{w}{2}\,\frac{h_1 + h_2}{h_1 - h_2} \end{gathered}`,
    symbols: [
      { tex: String.raw`\beta_{\max}`, key: "trapezoid_beta_max", unit: "°" },
      { tex: "D_0", key: "trapezoid_D0", unit: "m" },
      { tex: "D", key: "trapezoid_D", unit: "m" },
      { tex: "w", key: "trapezoid_w", unit: "m" },
      { tex: "h_1", key: "trapezoid_h1", unit: "m" },
      { tex: "h_2", key: "trapezoid_h2", unit: "m" },
    ],
  },
  reversal: {
    tex: String.raw`\cos\alpha_{\mathrm{u}} = -\frac{D_0}{D}`,
    symbols: [
      { tex: String.raw`\alpha_{\mathrm{u}}`, key: "trapezoid_alpha_u", unit: "°" },
      { tex: "D_0", key: "trapezoid_D0", unit: "m" },
      { tex: "D", key: "trapezoid_D", unit: "m" },
    ],
  },
});
