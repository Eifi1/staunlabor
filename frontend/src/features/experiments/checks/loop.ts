import { exhibitChecks } from "../check-types";
import cases from "./loop.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  block: {
    tex: String.raw`v^2 \ge g\,R, \qquad m g h = m g\,2R + \tfrac12 m v^2 \ \Rightarrow\ h = 2R + \frac{R}{2} = \frac52\,R`,
    symbols: [
      { tex: "v", key: "loop_v", unit: "m/s" },
      { tex: "R", key: "loop_R", unit: "m" },
      { tex: "h", key: "loop_h", unit: "m" },
      { tex: "m", key: "loop_m", unit: "kg" },
      G,
    ],
  },
  solid: {
    tex: String.raw`m g h = \tfrac12 m v^2 + \tfrac12 I \omega^2,\ \ I = \tfrac25 m r^2,\ \ \omega = \frac{v}{r} \ \Rightarrow\ h = 2R + \tfrac{7}{10}\,R = 2.7\,R`,
    symbols: [
      { tex: "h", key: "loop_h", unit: "m" },
      { tex: "R", key: "loop_R", unit: "m" },
      { tex: "I", key: "loop_I", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "loop_omega", unit: "1/s" },
      { tex: "r", key: "loop_r", unit: "m" },
      { tex: "v", key: "loop_v", unit: "m/s" },
      { tex: "m", key: "loop_m", unit: "kg" },
      G,
    ],
  },
  ucsb: {
    tex: String.raw`\omega = \frac{v}{r_c}, \qquad h = 2R + R\left[\frac12 + \frac15\,\frac{r^2}{r_c^2}\right]`,
    symbols: [
      { tex: "h", key: "loop_h", unit: "m" },
      { tex: "R", key: "loop_R", unit: "m" },
      { tex: "r", key: "loop_r", unit: "m" },
      { tex: "r_c", key: "loop_rc", unit: "m" },
      { tex: String.raw`\omega`, key: "loop_omega", unit: "1/s" },
      { tex: "v", key: "loop_v", unit: "m/s" },
    ],
  },
  vee: {
    tex: String.raw`r_c = r\cos 45^\circ \ \Rightarrow\ \frac{r^2}{r_c^2} = 2, \qquad \frac{h}{R} = 2 + \frac12 + \frac15 \cdot 2 = 2.9`,
    symbols: [
      { tex: "r", key: "loop_r", unit: "m" },
      { tex: "r_c", key: "loop_rc", unit: "m" },
      { tex: "h", key: "loop_h", unit: "m" },
      { tex: "R", key: "loop_R", unit: "m" },
    ],
  },
  six_g: {
    tex: String.raw`a_0 = g, \quad a_b = a_0 + 4g = 5g, \qquad \frac{N}{m g} = \frac{a_b + g}{g} = 6`,
    symbols: [
      { tex: "a_0", key: "loop_a0", unit: "m/s²" },
      { tex: "a_b", key: "loop_ab", unit: "m/s²" },
      { tex: "N", key: "loop_N", unit: "N" },
      { tex: "m", key: "loop_m", unit: "kg" },
      G,
    ],
  },
  leaves: {
    tex: String.raw`N = m\,\frac{v^2}{\rho} + m g \cos\varphi = 0, \quad v^2 = 2g\,(h - \rho\,(1 - \cos\varphi)) \ \Rightarrow\ \cos\varphi = -\frac{2\,(h - \rho)}{3\rho}`,
    symbols: [
      { tex: "N", key: "loop_N", unit: "N" },
      { tex: String.raw`\varphi`, key: "loop_phi", unit: "°" },
      { tex: String.raw`\rho`, key: "loop_rho", unit: "m" },
      { tex: "v", key: "loop_v", unit: "m/s" },
      { tex: "h", key: "loop_h", unit: "m" },
      { tex: "m", key: "loop_m", unit: "kg" },
      G,
    ],
  },
});
