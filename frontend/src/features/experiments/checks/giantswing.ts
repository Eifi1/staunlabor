import { exhibitChecks } from "../check-types";
import cases from "./giantswing.json";

const M = { tex: "m", key: "giantswing_m", unit: "kg" };
const G = { tex: "g", key: "giantswing_g", unit: "m/s²" };
const R0 = { tex: "r_0", key: "giantswing_r0", unit: "m" };
const I0 = { tex: "I_0", key: "giantswing_I0", unit: "kg·m²" };
const V0 = { tex: "v_0", key: "giantswing_v0", unit: "m/s" };
const V = { tex: "v", key: "giantswing_v", unit: "m/s" };
const W = { tex: "W", key: "giantswing_W", unit: "J" };
const F = { tex: "F", key: "giantswing_F", unit: "N" };

export const CHECKS = exhibitChecks(cases, {
  speed: {
    tex: String.raw`\begin{gathered} v = \frac{6.40 + 6.16 + 6.07}{3}\ \text{m/s} \\ v_0 = 1.92\ \text{m/s} \end{gathered}`,
    symbols: [V, V0],
  },
  force: {
    tex: String.raw`\begin{gathered} \frac{F}{m\,g} = \frac{4.39 + 4.02 + 4.63}{3} \\ v_0 = 1.92\ \text{m/s} \end{gathered}`,
    symbols: [F, M, G, V0],
  },
  fall: {
    tex: String.raw`\begin{gathered} \frac{F}{m\,g} = 1 + \frac{r_0\,\omega^2}{g} \\ \omega^2 = \frac{v_0^2}{r_0^2} + \frac{4\,m\,g\,r_0}{I_0} \\ v_0 = 0.3\ \text{m/s} \end{gathered}`,
    symbols: [F, M, G, R0, { tex: String.raw`\omega`, key: "giantswing_omega", unit: "rad/s" }, V0, I0],
  },
  stops: {
    tex: String.raw`\begin{gathered} \frac{I_0\,v_0^2}{2\,r_0^2} + m\,g\,r_0\,(1 - \cos\theta) \\ = W\,\frac{\theta}{360^\circ} \\ v_0 = 1\ \text{m/s}, \quad W = 120\ \text{J} \end{gathered}`,
    symbols: [I0, V0, R0, M, G, { tex: String.raw`\theta`, key: "giantswing_theta", unit: "°" }, W],
  },
  instant: {
    tex: String.raw`\begin{aligned} E_1 &= E_0 + 2\,m\,g\,r_0 - \tfrac{W}{2} \\ E_2 &= \frac{E_1}{q} - 2\,m\,g\,r_1 - \tfrac{W}{2} \\ \Delta E &= q\,E_2 - E_0 \\ r_1 &= r_0 - 5\ \text{cm} \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta E`, key: "giantswing_dE", unit: "J" },
      { tex: "E_0", key: "giantswing_E0", unit: "J" },
      { tex: "E_1", key: "giantswing_E1", unit: "J" },
      { tex: "E_2", key: "giantswing_E2", unit: "J" },
      { tex: "q", key: "giantswing_q" },
      R0,
      { tex: "r_1", key: "giantswing_r1", unit: "m" },
      M,
      G,
      W,
    ],
  },
});
