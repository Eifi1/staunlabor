import { exhibitChecks } from "../check-types";
import cases from "./cueball.json";

const RIM = { tex: String.raw`R\omega`, key: "cueball_rim", unit: "m/s" };
const V = { tex: "v", key: "cueball_v", unit: "m/s" };
const MU = { tex: String.raw`\mu_s`, key: "cueball_mus" };
const G = { tex: "g", key: "cueball_g", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  top: {
    tex: String.raw`\begin{aligned} \omega &= \frac{5}{2}\,\frac{v\,b}{R^2} \\ v &= 2\ \text{m/s}, \quad b = 0.4\,R \end{aligned}`,
    symbols: [
      { tex: String.raw`\omega`, key: "cueball_omega", unit: "rad/s" },
      V,
      { tex: "b", key: "cueball_b", unit: "m" },
      { tex: "R", key: "cueball_R", unit: "m" },
    ],
  },
  arrives: {
    tex: String.raw`\begin{aligned} R\omega_{\text{drag}} &= R\omega + \tfrac{5}{2}\,(v - v') \\ v' &= \sqrt{v^2 - 2\mu_s g x} \\ v &= 3\ \text{m/s} \\ R\omega &= -3\ \text{m/s} \\ x &= 0.6\ \text{m}, \quad \mu_s = 0.2 \end{aligned}`,
    symbols: [
      { tex: String.raw`R\omega_{\text{drag}}`, key: "cueball_rimdrag", unit: "m/s" },
      RIM,
      V,
      { tex: "v'", key: "cueball_v1", unit: "m/s" },
      MU,
      G,
      { tex: "x", key: "cueball_x", unit: "m" },
    ],
  },
  keeps: {
    tex: String.raw`\begin{aligned} v'' &= \frac{1 - e_b}{2}\,v', \quad e_b = 0.92 \\ v' &= \sqrt{v^2 - 2\mu_s g x} \end{aligned}`,
    symbols: [
      { tex: "v''", key: "cueball_v2", unit: "m/s" },
      { tex: "v'", key: "cueball_v1", unit: "m/s" },
      { tex: "e_b", key: "cueball_eb" },
      V,
      MU,
      G,
      { tex: "x", key: "cueball_x", unit: "m" },
    ],
  },
  skid: {
    tex: String.raw`\begin{aligned} d &= \frac{2\left(6v^2 - 5v\,R\omega - (R\omega)^2\right)}{49\,\mu_s g} \\ v &= 3\ \text{m/s}, \quad R\omega = -3\ \text{m/s} \end{aligned}`,
    symbols: [{ tex: "d", key: "cueball_d", unit: "m" }, V, RIM, MU, G],
  },
  stun: {
    tex: String.raw`\begin{aligned} d_s &= \frac{2\,(-R\omega)}{5\,\mu_s g}\left(v - \frac{-R\omega}{5}\right) \\ v &= 3\ \text{m/s}, \quad R\omega = -3\ \text{m/s} \end{aligned}`,
    symbols: [{ tex: "d_s", key: "cueball_ds", unit: "m" }, V, RIM, MU, G],
  },
  draw: {
    tex: String.raw`\begin{aligned} d_{\text{draw}} &= \frac{2\,(R\omega')^2}{49\,\mu_s g} \\ &\quad + \frac{\left(\tfrac{2}{7}R\omega'\right)^2}{2\,\mu_r g} \\ R\omega' &= -1.945\ \text{m/s} \\ \mu_r &= 0.01 \end{aligned}`,
    symbols: [
      { tex: String.raw`d_{\text{draw}}`, key: "cueball_ddraw", unit: "m" },
      { tex: String.raw`R\omega'`, key: "cueball_rimhit", unit: "m/s" },
      MU,
      { tex: String.raw`\mu_r`, key: "cueball_mur" },
      G,
    ],
  },
});
