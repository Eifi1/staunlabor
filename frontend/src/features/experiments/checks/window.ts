import { exhibitChecks } from "../check-types";
import cases from "./window.json";

export const CHECKS = exhibitChecks(cases, {
  critical: {
    tex: String.raw`\theta_c = \arcsin\frac{n_2}{n_1}`,
    symbols: [
      { tex: String.raw`\theta_c`, key: "window_critical", unit: "°" },
      { tex: "n_1", key: "window_n1" },
      { tex: "n_2", key: "window_n2" },
    ],
  },
  span: {
    tex: String.raw`\Theta = 2\,\theta_c`,
    symbols: [
      { tex: String.raw`\Theta`, key: "window_across", unit: "°" },
      { tex: String.raw`\theta_c`, key: "window_critical", unit: "°" },
    ],
  },
  squeeze: {
    tex: String.raw`\Delta = \theta_c - \theta_2, \qquad \sin\theta_2 = \frac{\sin\theta_1}{n}, \qquad \theta_1 = 90^\circ - \varepsilon`,
    symbols: [
      { tex: String.raw`\Delta`, key: "window_from_edge", unit: "°" },
      { tex: String.raw`\theta_2`, key: "window_refraction", unit: "°" },
      { tex: String.raw`\theta_1`, key: "window_incidence", unit: "°" },
      { tex: String.raw`\varepsilon`, key: "window_elevation", unit: "°" },
      { tex: "n", key: "window_n1" },
    ],
  },
  radius: {
    tex: String.raw`r = d\,\tan\theta_c`,
    symbols: [
      { tex: "r", key: "window_radius", unit: "m" },
      { tex: "d", key: "window_depth", unit: "m" },
      { tex: String.raw`\theta_c`, key: "window_critical", unit: "°" },
    ],
  },
  straight_up: {
    tex: String.raw`R_0 = \left(\frac{n_1 - n_2}{n_1 + n_2}\right)^2`,
    symbols: [
      { tex: "R_0", key: "window_straight_up" },
      { tex: "n_1", key: "window_air" },
      { tex: "n_2", key: "window_n1" },
    ],
  },
  fringe: {
    tex: String.raw`\delta = \arcsin\frac{1}{n_C} - \arcsin\frac{1}{n_F}, \qquad n^2 - 1 = \sum_{i=1}^{4} \frac{B_i\,\lambda^2}{\lambda^2 - C_i}`,
    symbols: [
      { tex: String.raw`\delta`, key: "window_fringe", unit: "°" },
      { tex: "n_C, n_F", key: "window_nCF" },
      { tex: String.raw`\lambda`, key: "window_lambda", unit: "µm" },
      { tex: String.raw`B_i, C_i`, key: "window_sellmeier" },
    ],
  },
});
