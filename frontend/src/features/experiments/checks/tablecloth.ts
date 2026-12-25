import { exhibitChecks } from "../check-types";
import cases from "./tablecloth.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  least_speed: {
    tex: String.raw`v_{\min} = \left(\sqrt{1 + \frac{\mu_D}{\mu_T}} + \frac{1}{\sqrt{1 + \mu_D/\mu_T}}\right)\sqrt{\frac{R\,\mu_D\,g}{2}}, \qquad R = 0.3\ \text{m}, \quad \mu_D = 0.2, \quad \mu_T = 0.4`,
    symbols: [
      { tex: String.raw`v_{\min}`, key: "tablecloth_vmin", unit: "m/s" },
      { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
      { tex: String.raw`\mu_T`, key: "tablecloth_muT" },
      { tex: "R", key: "tablecloth_R", unit: "m" },
      G,
    ],
  },
  at_edge: {
    tex: String.raw`d = \frac{v_V^2}{2g}\left(\frac{1}{\mu_D} + \frac{1}{\mu_T}\right) = R \quad \text{at} \quad v = v_{\min}`,
    symbols: [
      { tex: "d", key: "tablecloth_d", unit: "m" },
      { tex: "v_V", key: "tablecloth_vV", unit: "m/s" },
      { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
      { tex: String.raw`\mu_T`, key: "tablecloth_muT" },
      { tex: "R", key: "tablecloth_R", unit: "m" },
      { tex: String.raw`v_{\min}`, key: "tablecloth_vmin", unit: "m/s" },
      G,
    ],
  },
  off_speed: {
    tex: String.raw`v_V = v\left(1 - \sqrt{1 - \frac{2\,\mu_D\,g\,R}{v^2}}\right), \qquad v = 2\ \text{m/s}, \quad R = 0.3\ \text{m}, \quad \mu_D = 0.2`,
    symbols: [
      { tex: "v_V", key: "tablecloth_vV", unit: "m/s" },
      { tex: "v", key: "tablecloth_v", unit: "m/s" },
      { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
      { tex: "R", key: "tablecloth_R", unit: "m" },
      G,
    ],
  },
  slide: {
    tex: String.raw`d = \frac{v_V^2}{2g}\left(\frac{1}{\mu_D} + \frac{1}{\mu_T}\right), \qquad v = 1.5\ \text{m/s}, \quad R = 0.4\ \text{m}, \quad \mu_D = 0.16, \quad \mu_T = 0.4`,
    symbols: [
      { tex: "d", key: "tablecloth_d", unit: "m" },
      { tex: "v_V", key: "tablecloth_vV", unit: "m/s" },
      { tex: "v", key: "tablecloth_v", unit: "m/s" },
      { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
      { tex: String.raw`\mu_T`, key: "tablecloth_muT" },
      { tex: "R", key: "tablecloth_R", unit: "m" },
      G,
    ],
  },
  leave_speed: {
    tex: String.raw`\kappa^2 = \frac{v^2}{2\,\mu_D\,g\,R} \ge 1 \ \Rightarrow\ v_1 = \sqrt{2\,\mu_D\,g\,R}, \qquad R = 0.3\ \text{m}, \quad \mu_D = 0.2`,
    symbols: [
      { tex: String.raw`\kappa`, key: "tablecloth_kappa" },
      { tex: "v", key: "tablecloth_v", unit: "m/s" },
      { tex: "v_1", key: "tablecloth_v1", unit: "m/s" },
      { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
      { tex: "R", key: "tablecloth_R", unit: "m" },
      G,
    ],
  },
  impulse: {
    tex: String.raw`J = \mu_D\,m\,g\,t, \qquad v\,t - \tfrac{1}{2}\mu_D\,g\,t^2 = R, \qquad v = 1.5\ \text{m/s}, \quad R = 0.4\ \text{m}, \quad \mu_D = 0.16, \quad m = 0.6\ \text{kg}`,
    symbols: [
      { tex: "J", key: "tablecloth_J", unit: "N·s" },
      { tex: String.raw`\mu_D`, key: "tablecloth_muD" },
      { tex: "m", key: "tablecloth_m", unit: "kg" },
      { tex: "t", key: "tablecloth_t", unit: "s" },
      { tex: "v", key: "tablecloth_v", unit: "m/s" },
      { tex: "R", key: "tablecloth_R", unit: "m" },
      G,
    ],
  },
});
