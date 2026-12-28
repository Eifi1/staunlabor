import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./wave.json";
import { G, K_INTEGRAL, LENGTH, THETA, THETA0, TIME } from "./symbols";

const CYCLE: CheckSymbol = { tex: String.raw`\Gamma`, key: "cycle", unit: "s" };
const SWINGS: CheckSymbol = { tex: "N", key: "swings" };
const INDEX: CheckSymbol = { tex: "n", key: "index" };

export const CHECKS = exhibitChecks(cases, {
  textbook_lengths: {
    tex: String.raw`L = g\left(\frac{\Gamma}{2\pi\,(N + n)}\right)^2`,
    symbols: [LENGTH, G, CYCLE, SWINGS, INDEX],
  },
  tuned_lengths: {
    tex: String.raw`L = g\left(\frac{T_0}{2\pi}\right)^2, \qquad T_0 = \frac{\Gamma}{N + n}\cdot\frac{\pi}{2K\!\left(\sin\frac{\theta_0}{2}\right)}, \qquad K(k) = \int_0^{\pi/2} \frac{d\varphi}{\sqrt{1 - k^2 \sin^2\varphi}}`,
    symbols: [LENGTH, G, { tex: "T_0", key: "T0", unit: "s" }, CYCLE, SWINGS, INDEX, K_INTEGRAL, THETA0],
  },
  together: {
    tex: String.raw`\theta_n(\Gamma) = \theta_0, \qquad \Gamma = (N + n)\cdot 4K\!\left(\sin\frac{\theta_0}{2}\right)\sqrt{\frac{L}{g}}`,
    symbols: [
      { tex: String.raw`\theta_n`, key: "theta_n", unit: "°" },
      CYCLE,
      THETA0,
      SWINGS,
      INDEX,
      K_INTEGRAL,
      LENGTH,
      G,
    ],
  },
  third: {
    tex: String.raw`\sin\frac{\theta}{2} = \sin\frac{\theta_0}{2}\;\mathrm{sn}\!\left(\omega_0 t + K,\ \sin\frac{\theta_0}{2}\right), \qquad \omega_0 t = (N + n)\,\frac{4K}{3} \quad \Bigl(t = \frac{\Gamma}{3}\Bigr)`,
    symbols: [
      THETA,
      THETA0,
      { tex: String.raw`\mathrm{sn}`, key: "sn" },
      { tex: String.raw`\omega_0`, key: "omega0", unit: "1/s" },
      TIME,
      K_INTEGRAL,
      SWINGS,
      INDEX,
      CYCLE,
    ],
  },
  textbook_skew: {
    tex: String.raw`\Delta = 360^\circ\cdot(c - 1)\left(1 - \frac{\pi}{2K\!\left(\sin\frac{\theta_0}{2}\right)}\right)`,
    symbols: [{ tex: String.raw`\Delta`, key: "skew", unit: "°" }, { tex: "c", key: "count" }, K_INTEGRAL, THETA0],
  },
});
