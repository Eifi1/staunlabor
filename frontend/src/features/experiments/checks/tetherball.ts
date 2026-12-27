import { exhibitChecks } from "../check-types";
import cases from "./tetherball.json";

export const CHECKS = exhibitChecks(cases, {
  pulled: {
    tex: String.raw`\begin{gathered} W = \tfrac12 I'\omega'^2 - \tfrac12 I\,\omega^2 \\ I\,\omega = I'\omega', \quad I = m\,r^2 \\ \omega = 5\ \tfrac1{\text{s}}, \quad \omega' = 20\ \tfrac1{\text{s}} \end{gathered}`,
    symbols: [
      { tex: "W", key: "tetherball_W", unit: "J" },
      { tex: "I, I'", key: "tetherball_I", unit: "kg·m²" },
      { tex: String.raw`\omega, \omega'`, key: "tetherball_omega", unit: "1/s" },
      { tex: "m", key: "tetherball_m", unit: "kg" },
      { tex: "r", key: "tetherball_r", unit: "m" },
    ],
  },
  faster: {
    tex: String.raw`\frac{\omega'}{\omega} = \frac{I}{I'} = \frac{r^2}{(r/2)^2}`,
    symbols: [
      { tex: String.raw`\omega, \omega'`, key: "tetherball_omega", unit: "1/s" },
      { tex: "I, I'", key: "tetherball_I", unit: "kg·m²" },
      { tex: "r", key: "tetherball_r", unit: "m" },
    ],
  },
  wound: {
    tex: String.raw`\begin{gathered} W = 0 \\ E = \tfrac12\,m\,v_0^2 \end{gathered}`,
    symbols: [
      { tex: "W", key: "tetherball_W0", unit: "J" },
      { tex: "E", key: "tetherball_E", unit: "J" },
      { tex: "m", key: "tetherball_m", unit: "kg" },
      { tex: "v_0", key: "tetherball_v0", unit: "m/s" },
    ],
  },
  involute: {
    tex: String.raw`\begin{gathered} X = a\,(\cos u + u\sin u) \\ Y = a\,(\sin u - u\cos u) \\ d = \sqrt{X^2 + Y^2}, \quad u = \frac{\ell}{a} \end{gathered}`,
    symbols: [
      { tex: "X, Y", key: "tetherball_XY", unit: "m" },
      { tex: "a", key: "tetherball_a", unit: "m" },
      { tex: "u", key: "tetherball_u", unit: "rad" },
      { tex: "d", key: "tetherball_d", unit: "m" },
      { tex: String.raw`\ell`, key: "tetherball_l", unit: "m" },
    ],
  },
  winding_time: {
    tex: String.raw`\begin{gathered} t = \frac{a}{2\,v_0}\,(u_0^2 - u_1^2) \\ u_0 = \frac{\ell_0}{a}, \quad u_1 = \frac{\ell}{a} \end{gathered}`,
    symbols: [
      { tex: "t", key: "tetherball_t", unit: "s" },
      { tex: "a", key: "tetherball_a", unit: "m" },
      { tex: "v_0", key: "tetherball_v0", unit: "m/s" },
      { tex: "u_0, u_1", key: "tetherball_u", unit: "rad" },
      { tex: String.raw`\ell_0`, key: "tetherball_l0", unit: "m" },
      { tex: String.raw`\ell`, key: "tetherball_l", unit: "m" },
    ],
  },
  taken: {
    tex: String.raw`\begin{gathered} m\,\frac{\mathrm{d}\vec v}{\mathrm{d}t} = \vec T, \quad T = \frac{m\,v^2}{\ell} \\ L = m\,(x\,v_y - y\,v_x) \end{gathered}`,
    symbols: [
      { tex: "m", key: "tetherball_m", unit: "kg" },
      { tex: String.raw`\vec v, v`, key: "tetherball_v", unit: "m/s" },
      { tex: "t", key: "tetherball_t", unit: "s" },
      { tex: String.raw`\vec T, T`, key: "tetherball_T", unit: "N" },
      { tex: String.raw`\ell`, key: "tetherball_l", unit: "m" },
      { tex: "L", key: "tetherball_L", unit: "kg·m²/s" },
      { tex: "x, y", key: "tetherball_xy", unit: "m" },
      { tex: "v_x, v_y", key: "tetherball_vxy", unit: "m/s" },
    ],
  },
});
