import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./sphere.json";
import { FREQ, G, G_SHARE, INERTIA, K_INTEGRAL, MASS, THETA, THETA0, V } from "./symbols";

const F0: CheckSymbol = { tex: "f_0", key: "f0", unit: "Hz" };
const K_BALL: CheckSymbol = { tex: "k", key: "k" };
const RHO: CheckSymbol = { tex: String.raw`\rho`, key: "rho", unit: "m" };
const OMEGA: CheckSymbol = { tex: String.raw`\Omega`, key: "Omega", unit: "1/s" };

export const CHECKS = exhibitChecks(cases, {
  small_swing: {
    tex: String.raw`f_0 = \frac{1}{2\pi}\sqrt{\frac{g}{(1+k)\,\rho}}, \qquad k = \tfrac{2}{5}`,
    symbols: [F0, G, K_BALL, RHO],
  },
  hollow_ball: {
    tex: String.raw`f_0 = \frac{1}{2\pi}\sqrt{\frac{g}{(1+k)\,\rho}}, \qquad k = \tfrac{2}{3}`,
    symbols: [F0, G, K_BALL, RHO],
  },
  wide_swing: {
    tex: String.raw`f = f_0\,\frac{\pi}{2K\!\left(\sin\frac{\theta_0}{2}\right)}, \qquad K(k) = \int_0^{\pi/2} \frac{d\varphi}{\sqrt{1 - k^2 \sin^2\varphi}}`,
    symbols: [FREQ, F0, THETA0, K_INTEGRAL],
  },
  circle_any_size: {
    tex: String.raw`\rho\cos\theta = \frac{g'}{\Omega^2}, \qquad g' = \frac{g}{1+k}`,
    symbols: [RHO, THETA, G_SHARE, OMEGA, G, K_BALL],
  },
  wobble: {
    tex: String.raw`\omega = \Omega\sqrt{1 + 3\cos^2\theta}, \qquad \Omega^2 = \frac{g'}{\rho\cos\theta}`,
    symbols: [{ tex: String.raw`\omega`, key: "omega", unit: "1/s" }, OMEGA, THETA, G_SHARE, RHO],
  },
  energy: {
    tex: String.raw`E = \tfrac12\,(1+k)\,v^2 + g\,h`,
    symbols: [{ tex: "E", key: "E", unit: "J/kg" }, K_BALL, V, G, { tex: "h", key: "h", unit: "m" }],
  },
  grip: {
    tex: String.raw`\mu \ge \frac{\tan\theta}{1 + m r^2 / I} = \tfrac{2}{7}\tan\theta`,
    symbols: [{ tex: String.raw`\mu`, key: "mu" }, THETA, MASS, { tex: "r", key: "r", unit: "m" }, INERTIA],
  },
  leaves_wall: {
    tex: String.raw`\frac{N}{m} = g\cos\theta + 2g'(\cos\theta - \cos\theta_0) = 0 \;\Rightarrow\; \cos\theta = \frac{2\cos\theta_0}{3+k}`,
    symbols: [{ tex: "N", key: "N", unit: "N" }, MASS, G, THETA, G_SHARE, THETA0, K_BALL],
  },
});
