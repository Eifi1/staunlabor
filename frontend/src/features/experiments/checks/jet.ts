import { exhibitChecks } from "../check-types";
import cases from "./jet.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  critical: {
    tex: String.raw`\theta_c = \arcsin\frac{n_2}{n_1}`,
    symbols: [
      { tex: String.raw`\theta_c`, key: "jet_critical", unit: "°" },
      { tex: "n_1", key: "jet_n1" },
      { tex: "n_2", key: "jet_n2" },
    ],
  },
  snell: {
    tex: String.raw`\frac{\sin\theta_1}{\sin\theta_2} = \frac{n_2}{n_1}`,
    symbols: [
      { tex: String.raw`\theta_1`, key: "jet_incidence", unit: "°" },
      { tex: String.raw`\theta_2`, key: "jet_refraction", unit: "°" },
      { tex: "n_1", key: "jet_n1" },
      { tex: "n_2", key: "jet_n2" },
    ],
  },
  fresnel: {
    tex: String.raw`T = 1 - \tfrac12\,(R_s + R_p), \qquad R_s = \left(\frac{n_1\cos\theta_1 - n_2\cos\theta_2}{n_1\cos\theta_1 + n_2\cos\theta_2}\right)^2, \qquad R_p = \left(\frac{n_1\cos\theta_2 - n_2\cos\theta_1}{n_1\cos\theta_2 + n_2\cos\theta_1}\right)^2`,
    symbols: [
      { tex: "T", key: "jet_let_out" },
      { tex: "R_s, R_p", key: "reflectance" },
      { tex: String.raw`\theta_1`, key: "jet_incidence", unit: "°" },
      { tex: String.raw`\theta_2`, key: "jet_refraction", unit: "°" },
      { tex: "n_1", key: "jet_n1" },
      { tex: "n_2", key: "jet_n2" },
    ],
  },
  landing: {
    tex: String.raw`x = v\,t, \qquad v = \sqrt{2 g h}, \qquad t = \sqrt{\frac{2H}{g}}`,
    symbols: [
      { tex: "x", key: "jet_landing", unit: "m" },
      { tex: "v", key: "jet_speed", unit: "m/s" },
      { tex: "t", key: "jet_fall", unit: "s" },
      G,
      { tex: "h", key: "jet_level", unit: "m" },
      { tex: "H", key: "jet_drop", unit: "m" },
    ],
  },
});
