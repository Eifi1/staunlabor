import { exhibitChecks } from "../check-types";
import cases from "./fingerball.json";

const SPIN = { tex: String.raw`\Omega_{\min}`, key: "fingerball_least", unit: "1/s" };
const GRAVITY = { tex: "g", key: "fingerball_g", unit: "m/s²" };
const BALL = { tex: "r", key: "fingerball_r", unit: "m" };
const TIP = { tex: "b", key: "fingerball_b", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  solid: {
    tex: String.raw`\begin{aligned} \Omega_{\min} &= \frac{\sqrt{35\,g\,(r + b)}}{2\pi\,r} \\ r &= 0.12\ \text{m},\ b = 0.008\ \text{m} \end{aligned}`,
    symbols: [SPIN, GRAVITY, BALL, TIP],
  },
  point: {
    tex: String.raw`\begin{aligned} \Omega_{\min} &= \frac{\sqrt{4\,I_1'\,m\,g\,r}}{2\pi\,I_3} \\ I_3 &= \tfrac23\,m\,r^2 \\ I_1' &= \tfrac23\,m\,r^2 + m\,r^2 \end{aligned}`,
    symbols: [
      SPIN,
      { tex: "I_3", key: "fingerball_I3", unit: "kg·m²" },
      { tex: "I_1'", key: "fingerball_I1", unit: "kg·m²" },
      { tex: "m", key: "fingerball_m", unit: "kg" },
      GRAVITY,
      BALL,
    ],
  },
  page: {
    tex: String.raw`\begin{aligned} \Omega_{\min} &= \frac{\sqrt{c\,g\,(r + b)}}{2\pi\,r} \\ c &= \frac{4\,(1 + k)}{k^2} = 15 \\ k &= \tfrac23 \end{aligned}`,
    symbols: [SPIN, { tex: "c", key: "fingerball_c" }, { tex: "k", key: "fingerball_k" }, GRAVITY, BALL, TIP],
  },
  back: {
    tex: String.raw`\cos\frac{\theta_{\max}}{2} = \frac{\Omega}{\Omega_{\min}} = 0.98`,
    symbols: [
      { tex: String.raw`\theta_{\max}`, key: "fingerball_theta", unit: "°" },
      { tex: String.raw`\Omega`, key: "fingerball_spin", unit: "1/s" },
      SPIN,
    ],
  },
  time: {
    tex: String.raw`\begin{aligned} t &= \frac{\Omega_0 - \Omega_{\min}}{\alpha} \\ \alpha &= \frac{1}{2\pi}\cdot\frac{\tfrac23\,\mu\,m\,g\,a}{\tfrac23\,m\,r^2} \end{aligned}`,
    symbols: [
      { tex: "t", key: "fingerball_t", unit: "s" },
      { tex: String.raw`\Omega_0`, key: "fingerball_start", unit: "1/s" },
      SPIN,
      { tex: String.raw`\alpha`, key: "fingerball_alpha", unit: "1/s²" },
      { tex: String.raw`\mu`, key: "fingerball_mu" },
      { tex: "m", key: "fingerball_m", unit: "kg" },
      GRAVITY,
      { tex: "a", key: "fingerball_a", unit: "m" },
      BALL,
    ],
  },
});
