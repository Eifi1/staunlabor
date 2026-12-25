import { exhibitChecks } from "../check-types";
import cases from "./cartpole.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  pole: {
    tex: String.raw`\ddot\theta = \frac{g}{l}\sin\theta \approx \frac{g}{l}\,\theta \;\Rightarrow\; \theta \propto e^{\lambda t}, \quad \lambda = \sqrt{g/l}`,
    symbols: [
      { tex: String.raw`\theta`, key: "cp_theta", unit: "rad" },
      G,
      { tex: "l", key: "cp_l", unit: "m" },
      { tex: String.raw`\lambda`, key: "cp_lambda", unit: "1/s" },
    ],
  },
  double: {
    tex: String.raw`\omega_{1,2} = \omega_0\sqrt{2 \mp \sqrt 2}, \quad \omega_0^2 = \frac{g}{L} \;\Rightarrow\; g \to -g:\ \lambda = \omega_0\sqrt{2 + \sqrt 2}`,
    symbols: [
      { tex: String.raw`\omega_{1,2}`, key: "cp_omega", unit: "1/s" },
      { tex: String.raw`\omega_0`, key: "cp_omega0", unit: "1/s" },
      G,
      { tex: "L", key: "cp_l", unit: "m" },
      { tex: String.raw`\lambda`, key: "cp_lambda", unit: "1/s" },
    ],
  },
  hold: {
    tex: String.raw`\mathbf A_d = e^{\mathbf A T}: \quad A_{d,\theta\theta} = \cosh\!\left(\sqrt{g/l}\;T\right)`,
    symbols: [
      { tex: String.raw`\mathbf A_d`, key: "cp_ad" },
      { tex: String.raw`\mathbf A`, key: "cp_a", unit: "1/s, 1/s²" },
      { tex: "T", key: "cp_t", unit: "s" },
      G,
      { tex: "l", key: "cp_l", unit: "m" },
    ],
  },
  riccati: {
    tex: String.raw`\mathbf P = \mathbf A^{\mathsf T}\mathbf P\mathbf A - \mathbf A^{\mathsf T}\mathbf P\mathbf B\left(R + \mathbf B^{\mathsf T}\mathbf P\mathbf B\right)^{-1}\mathbf B^{\mathsf T}\mathbf P\mathbf A + \mathbf Q, \quad \mathbf F = \left(R + \mathbf B^{\mathsf T}\mathbf P\mathbf B\right)^{-1}\mathbf B^{\mathsf T}\mathbf P\mathbf A`,
    symbols: [
      { tex: String.raw`\mathbf A, \mathbf B`, key: "cp_ab" },
      { tex: String.raw`\mathbf Q, R`, key: "cp_qr" },
      { tex: String.raw`\mathbf P`, key: "cp_p" },
      { tex: String.raw`\mathbf F`, key: "cp_f", unit: "m/s²/rad" },
    ],
  },
  energy: {
    tex: String.raw`\frac{dE}{dt} = -m\,u\,l\,\dot\theta\cos\theta, \qquad u = \operatorname{sat}_{ng}\!\big(k\,(E - E_0)\big)\operatorname{sign}\!\big(\dot\theta\cos\theta\big)`,
    symbols: [
      { tex: "E, E_0", key: "cp_e", unit: "J" },
      { tex: "u", key: "cp_u", unit: "m/s²" },
      { tex: "m", key: "cp_m", unit: "kg" },
      { tex: "l", key: "cp_l", unit: "m" },
      { tex: String.raw`\theta, \dot\theta`, key: "cp_theta_rate", unit: "rad, rad/s" },
      { tex: "k", key: "cp_k" },
    ],
  },
  swing: {
    tex: String.raw`\boldsymbol\eta(0) = [\pi\ \pi\ \pi],\ \dot{\boldsymbol\eta}(0) = 0 \;\longrightarrow\; \boldsymbol\eta(T) = [0\ 0\ 0],\ \dot{\boldsymbol\eta}(T) = 0,\quad y(T) = \dot y(T) = 0`,
    symbols: [
      { tex: String.raw`\boldsymbol\eta`, key: "cp_eta", unit: "rad" },
      { tex: "y", key: "cp_y", unit: "m" },
      { tex: "T", key: "cp_transition", unit: "s" },
    ],
  },
});
