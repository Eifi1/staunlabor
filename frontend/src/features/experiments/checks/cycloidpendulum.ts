import { exhibitChecks } from "../check-types";
import cases from "./cycloidpendulum.json";

export const CHECKS = exhibitChecks(cases, {
  free: {
    tex: String.raw`\begin{gathered} T = 2\pi\sqrt{\frac{L}{g}}\;\Bigl(1 + \tfrac14\sin^2\tfrac{\theta_0}{2} \\ {}+ \tfrac{9}{64}\sin^4\tfrac{\theta_0}{2} + \dots\Bigr) \\ \theta_0 = 10^\circ \end{gathered}`,
    symbols: [
      { tex: "T", key: "cycloidpendulum_T", unit: "s" },
      { tex: "L", key: "cycloidpendulum_L", unit: "m" },
      { tex: "g", key: "cycloidpendulum_g", unit: "m/s²" },
      { tex: String.raw`\theta_0`, key: "cycloidpendulum_theta0", unit: "°" },
    ],
  },
  four_to_three: {
    tex: String.raw`\Delta R = 86\,400\ \text{s}\cdot\Bigl(\frac{T_0}{T_3} - \frac{T_0}{T_4}\Bigr)`,
    symbols: [
      { tex: String.raw`\Delta R`, key: "cycloidpendulum_dR", unit: "s/d" },
      { tex: "T_3, T_4", key: "cycloidpendulum_T34", unit: "s" },
      { tex: "T_0", key: "cycloidpendulum_T0", unit: "s" },
    ],
  },
  same_time: {
    tex: String.raw`T = 4\,\pi\sqrt{\frac{r}{g}}, \quad r = \frac{L}{4}`,
    symbols: [
      { tex: "T", key: "cycloidpendulum_T", unit: "s" },
      { tex: "r", key: "cycloidpendulum_r", unit: "m" },
      { tex: "g", key: "cycloidpendulum_g", unit: "m/s²" },
      { tex: "L", key: "cycloidpendulum_L", unit: "m" },
    ],
  },
  path: {
    tex: String.raw`\begin{gathered} x = r\,(2\theta + \sin 2\theta) \\ r = 0.25\ \text{m}, \quad \theta = 60^\circ \end{gathered}`,
    symbols: [
      { tex: "x", key: "cycloidpendulum_x", unit: "m" },
      { tex: "r", key: "cycloidpendulum_r", unit: "m" },
      { tex: String.raw`\theta`, key: "cycloidpendulum_theta", unit: "rad" },
    ],
  },
  moment: {
    tex: String.raw`\sin\theta = \sin\theta_0\,\cos\Bigl(\sqrt{\tfrac{g}{L}}\;t\Bigr)`,
    symbols: [
      { tex: String.raw`\theta`, key: "cycloidpendulum_theta", unit: "°" },
      { tex: String.raw`\theta_0`, key: "cycloidpendulum_theta0", unit: "°" },
      { tex: "g", key: "cycloidpendulum_g", unit: "m/s²" },
      { tex: "L", key: "cycloidpendulum_L", unit: "m" },
      { tex: "t", key: "cycloidpendulum_t", unit: "s" },
    ],
  },
  too_small: {
    tex: String.raw`\begin{gathered} \frac{\mathrm{d}^2 s}{\mathrm{d}t^2} = -g\,\sin\theta \\ s = L\,\bigl((1 - k)\,\theta + k\sin\theta\bigr) \\ k = 0.9 \end{gathered}`,
    symbols: [
      { tex: "s", key: "cycloidpendulum_s", unit: "m" },
      { tex: "t", key: "cycloidpendulum_t", unit: "s" },
      { tex: "g", key: "cycloidpendulum_g", unit: "m/s²" },
      { tex: String.raw`\theta`, key: "cycloidpendulum_theta", unit: "rad" },
      { tex: "L", key: "cycloidpendulum_L", unit: "m" },
      { tex: "k", key: "cycloidpendulum_k" },
    ],
  },
});
