import { exhibitChecks } from "../check-types";
import cases from "./sprinkler.json";

const RHO = { tex: String.raw`\rho`, key: "sprinkler_rho", unit: "kg/m³" };
const FLOW = { tex: "Q", key: "sprinkler_q", unit: "m³/s" };
const BORE = { tex: "A", key: "sprinkler_a", unit: "m²" };
const SPEED = { tex: "w", key: "sprinkler_w", unit: "m/s" };
const ARM = { tex: "R", key: "sprinkler_r", unit: "m" };
const TIP = { tex: "l", key: "sprinkler_l", unit: "m" };
const FRICTION = { tex: String.raw`M_\mathrm{r}`, key: "sprinkler_friction", unit: "N·m" };

export const CHECKS = exhibitChecks(cases, {
  suction: {
    tex: String.raw`\Delta p = \rho\,w^2, \quad w = \frac{Q}{2A}`,
    symbols: [{ tex: String.raw`\Delta p`, key: "sprinkler_dp", unit: "Pa" }, RHO, SPEED, FLOW, BORE],
  },
  jets: {
    tex: String.raw`M = \rho\,Q\,w\,R`,
    symbols: [{ tex: "M", key: "sprinkler_m", unit: "N·m" }, RHO, FLOW, SPEED, ARM],
  },
  blowing: {
    tex: String.raw`\begin{gathered} k\,\omega^2 + \rho Q\,(R^2 + l^2)\,\omega \\ = \rho Q\,w R - M_\mathrm{r} \\ k = \tfrac14\,\rho\,C_D\,d\,R^4 \end{gathered}`,
    symbols: [
      { tex: String.raw`\omega`, key: "sprinkler_omega", unit: "rad/s" },
      RHO,
      FLOW,
      ARM,
      TIP,
      SPEED,
      FRICTION,
      { tex: "k", key: "sprinkler_k", unit: "kg·m²" },
      { tex: "C_D", key: "sprinkler_cd" },
      { tex: "d", key: "sprinkler_d", unit: "m" },
    ],
  },
  start: {
    tex: String.raw`\omega = \frac{\rho\,R\,l\,Q}{J}`,
    symbols: [
      { tex: String.raw`\omega`, key: "sprinkler_omega", unit: "rad/s" },
      RHO,
      ARM,
      TIP,
      FLOW,
      { tex: "J", key: "sprinkler_j", unit: "kg·m²" },
    ],
  },
  slower: {
    tex: String.raw`\frac{\omega_\mathrm{out}}{\omega_\mathrm{in}} \approx 50`,
    symbols: [
      { tex: String.raw`\omega_\mathrm{out}`, key: "sprinkler_out", unit: "rad/s" },
      { tex: String.raw`\omega_\mathrm{in}`, key: "sprinkler_in", unit: "rad/s" },
    ],
  },
  least: {
    tex: String.raw`Q = \sqrt{\frac{2A\,M_\mathrm{r}}{\rho\,e}}`,
    symbols: [FLOW, BORE, FRICTION, RHO, { tex: "e", key: "sprinkler_e", unit: "m" }],
  },
});
