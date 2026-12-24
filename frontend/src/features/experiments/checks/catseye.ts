import { exhibitChecks } from "../check-types";
import cases from "./catseye.json";

export const CHECKS = exhibitChecks(cases, {
  reversal: {
    tex: String.raw`[a, b, c] \to [-a, b, c] \to [-a, -b, c] \to [-a, -b, -c], \qquad \angle\big([-a, -b, -c],\, -\vec d\big) = 0^\circ`,
    symbols: [
      { tex: "a, b, c", key: "catseye_abc" },
      { tex: String.raw`\vec d`, key: "catseye_d" },
    ],
  },
  triangle: {
    tex: String.raw`\eta_0 = 1 - \tfrac{1}{3} = \tfrac{2}{3}`,
    symbols: [{ tex: String.raw`\eta_0`, key: "catseye_eta0" }],
  },
  spoiled: {
    tex: String.raw`\gamma = \tfrac{4}{3}\sqrt6\,n\,\delta = 3.27\,n\,\delta, \qquad n = 1.4905,\ \delta = 1'`,
    symbols: [
      { tex: String.raw`\gamma`, key: "catseye_gamma", unit: "′" },
      { tex: "n", key: "catseye_n" },
      { tex: String.raw`\delta`, key: "catseye_delta", unit: "′" },
    ],
  },
  tir_leak: {
    tex: String.raw`\theta_c = \arcsin\frac{1}{n}, \quad \theta_r = \arccos\frac{1}{\sqrt3} - \theta_c, \quad \sin\theta = n\,\sin\theta_r, \qquad n = 1.455`,
    symbols: [
      { tex: String.raw`\theta_c`, key: "catseye_theta_c", unit: "°" },
      { tex: String.raw`\theta_r`, key: "catseye_theta_r", unit: "°" },
      { tex: String.raw`\theta`, key: "catseye_theta", unit: "°" },
      { tex: "n", key: "catseye_n" },
    ],
  },
  half_power: {
    tex: String.raw`\sigma_{\text{eff}}(\theta) = \eta^2(\theta)\,\sigma_{cc}, \qquad \eta^2(13^\circ) = 0.5`,
    symbols: [
      { tex: String.raw`\sigma_{\text{eff}}, \sigma_{cc}`, key: "catseye_sigma" },
      { tex: String.raw`\eta`, key: "catseye_eta" },
      { tex: String.raw`\theta`, key: "catseye_theta", unit: "°" },
    ],
  },
  moon_trip: {
    tex: String.raw`t = \frac{2L}{c}, \qquad L = 385\,000.6\ \text{km}, \quad c = 299\,792\,458\ \text{m/s}`,
    symbols: [
      { tex: "t", key: "catseye_t", unit: "s" },
      { tex: "L", key: "catseye_L", unit: "m" },
      { tex: "c", key: "catseye_c", unit: "m/s" },
    ],
  },
});
