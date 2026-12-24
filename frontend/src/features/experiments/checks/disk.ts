import { exhibitChecks } from "../check-types";
import cases from "./disk.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  steady: {
    tex: String.raw`\Omega^2 = \frac{4g}{a\,\alpha}, \qquad f = \frac{\Omega}{2\pi}`,
    symbols: [
      { tex: String.raw`\Omega`, key: "disk_Omega", unit: "1/s" },
      G,
      { tex: "a", key: "disk_a", unit: "m" },
      { tex: String.raw`\alpha`, key: "disk_alpha", unit: "rad" },
      { tex: "f", key: "disk_f", unit: "Hz" },
    ],
  },
  energy: {
    tex: String.raw`E = \frac32\,M g a\,\alpha`,
    symbols: [
      { tex: "E", key: "disk_E", unit: "J" },
      { tex: "M", key: "disk_M", unit: "kg" },
      G,
      { tex: "a", key: "disk_a", unit: "m" },
      { tex: String.raw`\alpha`, key: "disk_alpha", unit: "rad" },
    ],
  },
  tilt_law: {
    tex: String.raw`\alpha = A\,(t_0 - t)^{1/3}, \qquad A = \Bigl(\frac{2\pi\mu a}{M}\Bigr)^{1/3}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "disk_alpha", unit: "rad" },
      { tex: "A", key: "disk_A", unit: "rad/s^(1/3)" },
      { tex: "t_0", key: "disk_t0", unit: "s" },
      { tex: "t", key: "disk_t", unit: "s" },
      { tex: String.raw`\mu`, key: "disk_mu", unit: "Pa·s" },
      { tex: "a", key: "disk_a", unit: "m" },
      { tex: "M", key: "disk_M", unit: "kg" },
    ],
  },
  whirr_law: {
    tex: String.raw`\Omega \sim (t_0 - t)^{-1/6}`,
    symbols: [
      { tex: String.raw`\Omega`, key: "disk_Omega", unit: "1/s" },
      { tex: "t_0", key: "disk_t0", unit: "s" },
      { tex: "t", key: "disk_t", unit: "s" },
    ],
  },
  stop: {
    tex: String.raw`t_0 = \frac{\alpha_0^3\,M}{2\pi\mu a}, \qquad \mu = 2.791\cdot10^{-7}\,T^{0.7355}`,
    symbols: [
      { tex: "t_0", key: "disk_t0", unit: "s" },
      { tex: String.raw`\alpha_0`, key: "disk_alpha0", unit: "rad" },
      { tex: "M", key: "disk_M", unit: "kg" },
      { tex: String.raw`\mu`, key: "disk_mu", unit: "Pa·s" },
      { tex: "a", key: "disk_a", unit: "m" },
      { tex: "T", key: "disk_T", unit: "K" },
    ],
  },
  lift_off: {
    tex: String.raw`\tau = \Bigl(\frac{2a}{9g}\Bigr)^{3/5}\Bigl(\frac{2\pi\mu a}{M}\Bigr)^{1/5}, \qquad |a\,\ddot\alpha| = g`,
    symbols: [
      { tex: String.raw`\tau`, key: "disk_tau", unit: "s" },
      { tex: "a", key: "disk_a", unit: "m" },
      G,
      { tex: String.raw`\mu`, key: "disk_mu", unit: "Pa·s" },
      { tex: "M", key: "disk_M", unit: "kg" },
      { tex: String.raw`\ddot\alpha`, key: "disk_alpha_dd", unit: "rad/s²" },
    ],
  },
});
