import { exhibitChecks } from "../check-types";
import cases from "./tippe.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  upright: {
    tex: String.raw`n_1 = \left(1 - \frac{a}{R}\right)\sqrt{\frac{M g a}{C\,\big(A/C - (1 - a/R)\big)}}`,
    symbols: [
      { tex: "n_1", key: "tippe_n1", unit: "rad/s" },
      { tex: "M", key: "tippe_M", unit: "kg" },
      { tex: "a", key: "tippe_a", unit: "m" },
      { tex: "R", key: "tippe_R", unit: "m" },
      { tex: "A, C", key: "tippe_AC", unit: "kg·m²" },
      G,
    ],
  },
  part_way: {
    tex: String.raw`\theta_f = \arccos\frac{a}{R\,(1 - A/C)}, \qquad 1 + \frac{a}{R} < \frac{A}{C}`,
    symbols: [
      { tex: String.raw`\theta_f`, key: "tippe_thetaf", unit: "rad" },
      { tex: "a", key: "tippe_a", unit: "m" },
      { tex: "R", key: "tippe_R", unit: "m" },
      { tex: "A, C", key: "tippe_AC", unit: "kg·m²" },
    ],
  },
  inverted: {
    tex: String.raw`-\varepsilon\mu\,(1 + \varepsilon)^4 + \mathrm{Fr}^2\,(1 - \varepsilon)^2\,\big(\sigma(1 + \varepsilon) - 1\big) > 0, \qquad \Omega = \mathrm{Fr}\,\sqrt{g/R}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "tippe_eps" },
      { tex: String.raw`\mu = M R^2/A`, key: "tippe_mass" },
      { tex: String.raw`\sigma = C/A`, key: "tippe_sigma" },
      { tex: String.raw`\mathrm{Fr}`, key: "tippe_Fr" },
      { tex: String.raw`\Omega`, key: "tippe_Omega0", unit: "rad/s" },
      { tex: "R", key: "tippe_R", unit: "m" },
      G,
    ],
  },
  jellett: {
    tex: String.raw`\lambda = C\,n_0\,(R\cos\theta_0 - a) = C\,\Omega\,(R + a), \qquad \omega_3 = -\Omega`,
    symbols: [
      { tex: String.raw`\lambda`, key: "tippe_lambda", unit: "kg·m³/s" },
      { tex: "n_0", key: "tippe_n0", unit: "rad/s" },
      { tex: String.raw`\theta_0`, key: "tippe_theta0", unit: "rad" },
      { tex: String.raw`\Omega`, key: "tippe_Omega", unit: "rad/s" },
      { tex: String.raw`\omega_3`, key: "tippe_omega3", unit: "rad/s" },
      { tex: "C", key: "tippe_C", unit: "kg·m²" },
      { tex: "a, R", key: "tippe_aR", unit: "m" },
    ],
  },
  energy: {
    tex: String.raw`\tfrac12\,C\,n_0^2 + M g\,(R - a\cos\theta_0) = \tfrac12\,C\,\Omega^2 + M g\,(R + a), \qquad \Omega = n_0\,\frac{R\cos\theta_0 - a}{R + a}`,
    symbols: [
      { tex: "n_0", key: "tippe_n0", unit: "rad/s" },
      { tex: String.raw`\Omega`, key: "tippe_Omega", unit: "rad/s" },
      { tex: String.raw`\theta_0`, key: "tippe_theta0", unit: "rad" },
      { tex: "M", key: "tippe_M", unit: "kg" },
      { tex: "C", key: "tippe_C", unit: "kg·m²" },
      { tex: "a, R", key: "tippe_aR", unit: "m" },
      G,
    ],
  },
  level: {
    tex: String.raw`\theta(t_{1/2}) = \frac{\pi}{2}, \qquad \mathbf F = -\mu N\,\frac{\mathbf v_P}{\sqrt{|\mathbf v_P|^2 + \Lambda^2}}`,
    symbols: [
      { tex: String.raw`t_{1/2}`, key: "tippe_thalf", unit: "s" },
      { tex: String.raw`\theta`, key: "tippe_theta", unit: "rad" },
      { tex: String.raw`\mathbf F`, key: "tippe_F", unit: "N" },
      { tex: String.raw`\mu`, key: "tippe_mu" },
      { tex: "N", key: "tippe_N", unit: "N" },
      { tex: String.raw`\mathbf v_P`, key: "tippe_vP", unit: "m/s" },
      { tex: String.raw`\Lambda`, key: "tippe_Lambda", unit: "m/s" },
    ],
  },
});
