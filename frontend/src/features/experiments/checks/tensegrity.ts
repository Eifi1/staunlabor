import { exhibitChecks } from "../check-types";
import cases from "./tensegrity.json";

export const CHECKS = exhibitChecks(cases, {
  burkhardt: {
    tex: String.raw`t^2 = s^2 + 2r^2\cos\tfrac{5\pi}{6} - 2r^2\cos\!\left(-\tfrac{\pi}{6}\right), \qquad r = \frac{u}{2\sin(\pi/3)}, \quad s = 7\ \text{in}, \ u = 3\ \text{in}`,
    symbols: [
      { tex: "t", key: "tensegrity_t", unit: "in" },
      { tex: "s", key: "tensegrity_s", unit: "in" },
      { tex: "r", key: "tensegrity_r", unit: "in" },
      { tex: "u", key: "tensegrity_u", unit: "in" },
    ],
  },
  twist: {
    tex: String.raw`\theta = \pi\left(\tfrac{1}{2} - \tfrac{j}{v}\right) + \tfrac{2\pi j}{v} = \tfrac{5\pi}{6} = 150^\circ \qquad (v = 3,\ j = 1)`,
    symbols: [
      { tex: String.raw`\theta`, key: "tensegrity_theta", unit: "°" },
      { tex: "v", key: "tensegrity_v" },
      { tex: "j", key: "tensegrity_jj" },
    ],
  },
  equal: {
    tex: String.raw`\frac{t}{u} = \frac{\sqrt{s^2 - 2u^2/\sqrt{3}}}{u}, \qquad s = 1.468\,u`,
    symbols: [
      { tex: "t", key: "tensegrity_t", unit: "m" },
      { tex: "u", key: "tensegrity_u", unit: "m" },
      { tex: "s", key: "tensegrity_s", unit: "m" },
    ],
  },
  self_stress: {
    tex: String.raw`\frac{q_l}{q_b} = \sqrt{3}, \qquad q_s = -q_l, \qquad q_l^2 = 3\,q_b\,q_t`,
    symbols: [
      { tex: "q_l", key: "tensegrity_ql", unit: "N/m" },
      { tex: "q_b", key: "tensegrity_qb", unit: "N/m" },
      { tex: "q_t", key: "tensegrity_qt", unit: "N/m" },
      { tex: "q_s", key: "tensegrity_qs", unit: "N/m" },
    ],
  },
  no_prestress: {
    tex: String.raw`3j - b - 6 = m - s_s = 0, \quad s_s = 1 \ \Rightarrow\ m = 1: \qquad \lambda_7 = 0`,
    symbols: [
      { tex: "j", key: "tensegrity_j" },
      { tex: "b", key: "tensegrity_b" },
      { tex: "m", key: "tensegrity_m" },
      { tex: "s_s", key: "tensegrity_ss" },
      { tex: String.raw`\lambda_7`, key: "tensegrity_lambda7", unit: "N/m" },
    ],
  },
  prestress: {
    tex: String.raw`\lambda_7 \approx \frac{\mathbf{m}^{\mathsf T} S\,\mathbf{m}}{\mathbf{m}^{\mathsf T}\mathbf{m}} = \frac{3\sqrt{3}\,T\,r^2/t}{\tfrac{3}{2}\left(r^2 + (\mathrm{d}h/\mathrm{d}\theta)^2\right)}, \qquad \frac{\mathrm{d}h}{\mathrm{d}\theta} = -\frac{r^2\sin\theta}{h}`,
    symbols: [
      { tex: String.raw`\lambda_7`, key: "tensegrity_lambda7", unit: "N/m" },
      { tex: String.raw`\mathbf{m}`, key: "tensegrity_mvec", unit: "m" },
      { tex: "S", key: "tensegrity_S", unit: "N/m" },
      { tex: "T", key: "tensegrity_T", unit: "N" },
      { tex: "r", key: "tensegrity_r", unit: "m" },
      { tex: "t", key: "tensegrity_t", unit: "m" },
      { tex: "h", key: "tensegrity_h", unit: "m" },
      { tex: String.raw`\theta`, key: "tensegrity_theta", unit: "rad" },
    ],
  },
});
