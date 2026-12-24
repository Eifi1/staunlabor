import { exhibitChecks } from "../check-types";
import cases from "./mill.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  spin: {
    tex: String.raw`\omega = \frac{\Omega\,R}{a}`,
    symbols: [
      { tex: String.raw`\omega`, key: "mill_omega", unit: "1/s" },
      { tex: String.raw`\Omega`, key: "mill_Omega", unit: "1/s" },
      { tex: "R", key: "mill_R", unit: "m" },
      { tex: "a", key: "mill_a", unit: "m" },
    ],
  },
  magnus: {
    tex: String.raw`\frac{\Delta N}{m\,g} = \frac{a\,\Omega^2}{2\,g}`,
    symbols: [
      { tex: String.raw`\Delta N`, key: "mill_dN", unit: "N" },
      { tex: "m", key: "mill_m", unit: "kg" },
      G,
      { tex: "a", key: "mill_a", unit: "m" },
      { tex: String.raw`\Omega`, key: "mill_Omega", unit: "1/s" },
    ],
  },
  twice: {
    tex: String.raw`\Omega_2 = \sqrt{\frac{2\,g}{a}}`,
    symbols: [
      { tex: String.raw`\Omega_2`, key: "mill_Omega2", unit: "1/s" },
      G,
      { tex: "a", key: "mill_a", unit: "m" },
    ],
  },
  ring: {
    tex: String.raw`\Delta N = \frac{I_s\,\Omega^2}{a}, \qquad I_s = m\,a^2, \qquad \frac{\Delta N}{m\,g} = \frac{a\,\Omega^2}{g}`,
    symbols: [
      { tex: String.raw`\Delta N`, key: "mill_dN", unit: "N" },
      { tex: "I_s", key: "mill_Is_ring", unit: "kg·m²" },
      { tex: String.raw`\Omega`, key: "mill_Omega", unit: "1/s" },
      { tex: "a", key: "mill_a", unit: "m" },
      { tex: "m", key: "mill_m", unit: "kg" },
      G,
    ],
  },
  couple: {
    tex: String.raw`\Delta N\,R = \Omega\,L, \qquad L = I_s\,\omega, \qquad I_s = \tfrac12\,m\,a^2, \qquad \omega = \frac{\Omega\,R}{a}`,
    symbols: [
      { tex: String.raw`\Delta N`, key: "mill_hold", unit: "N" },
      { tex: "R", key: "mill_R", unit: "m" },
      { tex: String.raw`\Omega`, key: "mill_Omega", unit: "1/s" },
      { tex: "L", key: "mill_L", unit: "kg·m²/s" },
      { tex: "I_s", key: "mill_Is", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "mill_omega", unit: "1/s" },
      { tex: "m", key: "mill_m", unit: "kg" },
      { tex: "a", key: "mill_a", unit: "m" },
    ],
  },
  pull: {
    tex: String.raw`F_c = m\,R\,\Omega^2`,
    symbols: [
      { tex: "F_c", key: "mill_F", unit: "N" },
      { tex: "m", key: "mill_m", unit: "kg" },
      { tex: "R", key: "mill_R", unit: "m" },
      { tex: String.raw`\Omega`, key: "mill_Omega", unit: "1/s" },
    ],
  },
});
