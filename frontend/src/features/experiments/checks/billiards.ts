import { exhibitChecks } from "../check-types";
import cases from "./billiards.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  stun: {
    tex: String.raw`\vec v\,'_C \cdot \vec v\,'_O = 0, \qquad \theta + \varphi = 90^\circ`,
    symbols: [
      { tex: String.raw`\vec v\,'_C`, key: "billiards_vC", unit: "m/s" },
      { tex: String.raw`\vec v\,'_O`, key: "billiards_vO", unit: "m/s" },
      { tex: String.raw`\theta`, key: "billiards_theta", unit: "°" },
      { tex: String.raw`\varphi`, key: "billiards_phi", unit: "°" },
    ],
  },
  half_ball: {
    tex: String.raw`\tan\theta = \frac{\sin\varphi\,\cos\varphi}{\sin^2\varphi + \frac25}, \qquad \varphi = \arcsin(1 - f)`,
    symbols: [
      { tex: String.raw`\theta`, key: "billiards_theta", unit: "°" },
      { tex: String.raw`\varphi`, key: "billiards_phi", unit: "°" },
      { tex: "f", key: "billiards_f" },
    ],
  },
  widest: {
    tex: String.raw`\sin\varphi = \frac{\sqrt2}{3}, \qquad \tan\theta_{\max} = \frac{\sin\varphi\,\cos\varphi}{\sin^2\varphi + \frac25}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "billiards_phi", unit: "°" },
      { tex: String.raw`\theta`, key: "billiards_theta", unit: "°" },
    ],
  },
  draw: {
    tex: String.raw`\vec v_f = \tfrac57\,\vec v_0 + \tfrac27\,\vec\omega_0\times\vec r, \qquad \tan\theta = \frac{5v\sin\varphi\cos\varphi}{5v\sin^2\varphi - 2R\omega}`,
    symbols: [
      { tex: String.raw`\vec v_f`, key: "billiards_vf", unit: "m/s" },
      { tex: String.raw`\vec v_0`, key: "billiards_v0", unit: "m/s" },
      { tex: String.raw`\vec\omega_0`, key: "billiards_omega0", unit: "1/s" },
      { tex: String.raw`\vec r`, key: "billiards_r", unit: "m" },
      { tex: String.raw`\theta`, key: "billiards_theta", unit: "°" },
      { tex: "v", key: "billiards_v", unit: "m/s" },
      { tex: String.raw`\varphi`, key: "billiards_phi", unit: "°" },
      { tex: "R", key: "billiards_R", unit: "m" },
      { tex: String.raw`\omega`, key: "billiards_omega", unit: "1/s" },
    ],
  },
  roll: {
    tex: String.raw`d = \frac{12\,v^2}{49\,\mu g}`,
    symbols: [
      { tex: "d", key: "billiards_d", unit: "m" },
      { tex: "v", key: "billiards_v", unit: "m/s" },
      { tex: String.raw`\mu`, key: "billiards_mu" },
      G,
    ],
  },
  bend: {
    tex: String.raw`\Delta t = \frac{2u_0}{7\mu g} = \frac{2v\sin\varphi}{7\mu g}\sqrt{\cos^2\varphi + \Bigl(\sin\varphi - \frac{1}{\sin\varphi}\Bigr)^2}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "billiards_dt", unit: "s" },
      { tex: "u_0", key: "billiards_u0", unit: "m/s" },
      { tex: "v", key: "billiards_v", unit: "m/s" },
      { tex: String.raw`\varphi`, key: "billiards_phi", unit: "°" },
      { tex: String.raw`\mu`, key: "billiards_mu" },
      G,
    ],
  },
});
