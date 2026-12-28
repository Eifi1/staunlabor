import { exhibitChecks } from "../check-types";
import cases from "./spinningplate.json";

const LEAST = { tex: String.raw`\omega_\text{min}`, key: "spinningplate_least", unit: "rad/s" };
const ALONG = { tex: "C", key: "spinningplate_C", unit: "m²" };
const ACROSS = { tex: "A", key: "spinningplate_A", unit: "m²" };
const GRAVITY = { tex: "g", key: "spinningplate_g", unit: "m/s²" };
const HEIGHT = { tex: "h", key: "spinningplate_h", unit: "m" };
const TURNING = { tex: String.raw`\omega`, key: "spinningplate_omega", unit: "rad/s" };
const TURNS = { tex: "f", key: "spinningplate_f", unit: "1/s" };

export const CHECKS = exhibitChecks(cases, {
  needed: {
    tex: String.raw`\begin{gathered}\omega_\text{min} = \frac{\sqrt{4\,A\,g\,h}}{C} \\ = \frac{\sqrt{4\cdot 0.0037\cdot 9.80665\cdot 0.01}}{0.0072} \\ f = \frac{\omega_\text{min}}{2\pi}\end{gathered}`,
    symbols: [LEAST, ACROSS, GRAVITY, HEIGHT, ALONG, TURNS],
  },
  hoop: {
    tex: String.raw`\begin{gathered}\omega_\text{min} = \frac{\sqrt{4\,A\,g\,h}}{C} \\ = \frac{\sqrt{4\cdot 0.0073\cdot 9.80665\cdot 0.01}}{0.0144} \\ f = \frac{\omega_\text{min}}{2\pi}\end{gathered}`,
    symbols: [LEAST, ACROSS, GRAVITY, HEIGHT, ALONG, TURNS],
  },
  lasts: {
    tex: String.raw`\begin{gathered}t = \frac{\omega - \omega_\text{min}}{\alpha} \\ \alpha = \frac{\tfrac23\,\mu\,g\,a}{C}\end{gathered}`,
    symbols: [
      { tex: "t", key: "spinningplate_t", unit: "s" },
      TURNING,
      LEAST,
      { tex: String.raw`\alpha`, key: "spinningplate_alpha", unit: "rad/s²" },
      { tex: String.raw`\mu`, key: "spinningplate_mu" },
      GRAVITY,
      { tex: "a", key: "spinningplate_a", unit: "m" },
      ALONG,
    ],
  },
  nod: {
    tex: String.raw`\cos\frac{\theta}{2} = \frac{\omega}{\omega_\text{min}} = 0.98`,
    symbols: [{ tex: String.raw`\theta`, key: "spinningplate_theta", unit: "°" }, TURNING, LEAST],
  },
  round: {
    tex: String.raw`T = 2\pi\,\frac{C\,\omega}{g\,h}`,
    symbols: [{ tex: "T", key: "spinningplate_T", unit: "s" }, ALONG, TURNING, GRAVITY, HEIGHT],
  },
  hangs: {
    tex: String.raw`T = 2\pi\sqrt{\frac{A}{g\,l}}`,
    symbols: [
      { tex: "T", key: "spinningplate_swing", unit: "s" },
      ACROSS,
      GRAVITY,
      { tex: "l", key: "spinningplate_l", unit: "m" },
    ],
  },
});
