import { exhibitChecks } from "../check-types";
import cases from "./precession.json";

export const CHECKS = exhibitChecks(cases, {
  rate: {
    tex: String.raw`p = p_S + p_M, \qquad p_{S,M} \approx \frac{3}{2}\,\frac{GM}{a^3(1 - e^2)^{3/2}}\,H\,\frac{\cos\varepsilon}{\omega}`,
    symbols: [
      { tex: "p", key: "precession_p", unit: "″/a" },
      { tex: "p_S", key: "precession_pS", unit: "″/a" },
      { tex: "p_M", key: "precession_pM", unit: "″/a" },
      { tex: "GM", key: "precession_GM", unit: "m³/s²" },
      { tex: "a", key: "precession_a", unit: "m" },
      { tex: "e", key: "precession_e" },
      { tex: "H", key: "precession_H" },
      { tex: String.raw`\varepsilon`, key: "precession_eps", unit: "°" },
      { tex: String.raw`\omega`, key: "precession_omega", unit: "rad/s" },
    ],
  },
  sun: {
    tex: String.raw`p_S = \frac{3}{2}\,\frac{GM}{a^3(1 - e^2)^{3/2}}\,H\,\frac{\cos\varepsilon}{\omega}`,
    symbols: [
      { tex: "p_S", key: "precession_pS", unit: "″/a" },
      { tex: "GM", key: "precession_GM", unit: "m³/s²" },
      { tex: "a", key: "precession_a", unit: "m" },
      { tex: "e", key: "precession_e" },
      { tex: "H", key: "precession_H" },
      { tex: String.raw`\varepsilon`, key: "precession_eps", unit: "°" },
      { tex: String.raw`\omega`, key: "precession_omega", unit: "rad/s" },
    ],
  },
  moon: {
    tex: String.raw`p_M = \frac{3}{2}\,\frac{GM\,(1 - \frac{3}{2}\sin^2 i)}{a^3(1 - e^2)^{3/2}}\,H\,\frac{\cos\varepsilon}{\omega}`,
    symbols: [
      { tex: "p_M", key: "precession_pM", unit: "″/a" },
      { tex: "GM", key: "precession_GM", unit: "m³/s²" },
      { tex: "i", key: "precession_i", unit: "°" },
      { tex: "a", key: "precession_a", unit: "m" },
      { tex: "e", key: "precession_e" },
      { tex: "H", key: "precession_H" },
      { tex: String.raw`\varepsilon`, key: "precession_eps", unit: "°" },
      { tex: String.raw`\omega`, key: "precession_omega", unit: "rad/s" },
    ],
  },
  polaris: {
    tex: String.raw`d = |\sigma - \varepsilon|`,
    symbols: [
      { tex: "d", key: "precession_d", unit: "°" },
      { tex: String.raw`\sigma`, key: "precession_sigma", unit: "°" },
      { tex: String.raw`\varepsilon`, key: "precession_eps", unit: "°" },
    ],
  },
  thuban: {
    tex: String.raw`t = \frac{\lambda_\ast - 90^\circ}{p}`,
    symbols: [
      { tex: "t", key: "precession_t", unit: "a" },
      { tex: String.raw`\lambda_\ast`, key: "precession_lstar", unit: "°" },
      { tex: "p", key: "precession_p", unit: "″/a" },
    ],
  },
  vega: {
    tex: String.raw`d = \sigma - \varepsilon`,
    symbols: [
      { tex: "d", key: "precession_d", unit: "°" },
      { tex: String.raw`\sigma`, key: "precession_sigma", unit: "°" },
      { tex: String.raw`\varepsilon`, key: "precession_eps", unit: "°" },
    ],
  },
});
