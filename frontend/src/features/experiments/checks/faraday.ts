import { exhibitChecks } from "../check-types";
import cases from "./faraday.json";

export const CHECKS = exhibitChecks(cases, {
  turvey: {
    tex: String.raw`\beta = \int V H\,\mathrm{d}l, \quad H(z) = \frac{NI}{2}\left(\frac{z + l/2}{l\sqrt{R^2 + (z + l/2)^2}} - \frac{z - l/2}{l\sqrt{R^2 + (z - l/2)^2}}\right), \quad V = 3.98\ \mu\text{rad/A}`,
    symbols: [
      { tex: String.raw`\beta`, key: "faraday_beta", unit: "°" },
      { tex: "V", key: "faraday_VH", unit: "rad/A" },
      { tex: "H", key: "faraday_H", unit: "A/m" },
      { tex: "N, I", key: "faraday_NI", unit: "A" },
      { tex: "l, R", key: "faraday_lR", unit: "m" },
      { tex: "z", key: "faraday_z", unit: "m" },
    ],
  },
  malus: {
    tex: String.raw`I = I_0\cos^2(\theta - \beta), \quad \theta = 90^\circ, \qquad \beta(\lambda) = \beta(643.3\ \text{nm})\left(\frac{643.3\ \text{nm}}{\lambda}\right)^{2.1}`,
    symbols: [
      { tex: String.raw`I/I_0`, key: "faraday_share" },
      { tex: String.raw`\theta`, key: "faraday_theta", unit: "°" },
      { tex: String.raw`\beta`, key: "faraday_beta", unit: "°" },
      { tex: String.raw`\lambda`, key: "faraday_lambda", unit: "nm" },
    ],
  },
  garnet: {
    tex: String.raw`|V(\lambda)| = \frac{F\lambda_0^2}{\lambda^2 - \lambda_0^2} + G, \qquad F = 820.3\ \text{rad/(T·m)},\ G = -6.2\ \text{rad/(T·m)},\ \lambda_0 = 239.3\ \text{nm}`,
    symbols: [
      { tex: "V", key: "faraday_V", unit: "rad/(T·m)" },
      { tex: String.raw`\lambda`, key: "faraday_lambda", unit: "nm" },
      { tex: "F, G", key: "faraday_FG", unit: "rad/(T·m)" },
      { tex: String.raw`\lambda_0`, key: "faraday_lambda0", unit: "nm" },
    ],
  },
  there_and_back: {
    tex: String.raw`\beta_2 = \beta + \beta = 2\beta, \qquad \alpha_2 = \alpha - \alpha = 0`,
    symbols: [
      { tex: String.raw`\beta, \beta_2`, key: "faraday_beta2", unit: "°" },
      { tex: String.raw`\alpha, \alpha_2`, key: "faraday_alpha", unit: "°" },
    ],
  },
  heavy_glass: {
    tex: String.raw`\frac{\beta_S}{\beta_W} = \frac{6.0}{1.0}`,
    symbols: [{ tex: String.raw`\beta_S, \beta_W`, key: "faraday_betaSW", unit: "°" }],
  },
  blue: {
    tex: String.raw`\frac{V(450\ \text{nm})}{V(643.3\ \text{nm})} = \left(\frac{643.3\ \text{nm}}{450\ \text{nm}}\right)^2, \qquad V \propto \lambda^{-2}`,
    symbols: [
      { tex: "V", key: "faraday_V", unit: "rad/(T·m)" },
      { tex: String.raw`\lambda`, key: "faraday_lambda", unit: "nm" },
    ],
  },
});
