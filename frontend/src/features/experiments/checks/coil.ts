import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./coil.json";
import { G, K_INTEGRAL, LC_I, L_COIL, TAU, THETA0, TIME, T_PERIOD, V } from "./symbols";

const R_COIL: CheckSymbol = { tex: "R", key: "R", unit: "Ω" };
const PSI: CheckSymbol = { tex: String.raw`\Psi`, key: "Psi", unit: "Wb" };

export const CHECKS = exhibitChecks(cases, {
  rl_rise: {
    tex: String.raw`I(t) = \frac{U}{R}\left(1 - e^{-t/\tau}\right), \qquad \tau = \frac{L}{R}`,
    symbols: [{ tex: "I", key: "current", unit: "A" }, { tex: "U", key: "U", unit: "V" }, R_COIL, TIME, TAU, L_COIL],
  },
  wheeler: {
    tex: String.raw`L = \frac{a^2 n^2}{9a + 10b}\ \mu\mathrm{H}`,
    symbols: [
      { tex: "L", key: "L", unit: "µH" },
      { tex: "a", key: "a_in", unit: "in" },
      { tex: "b", key: "b_in", unit: "in" },
      { tex: "n", key: "n" },
    ],
  },
  flux_centre: {
    tex: String.raw`\Psi = \sum_{j=1}^{n} \frac{\mu_0\, m\, a^2}{2\,(a^2 + z_j^2)^{3/2}}, \qquad m = \frac{B_r V}{\mu_0}`,
    symbols: [
      PSI,
      { tex: "n", key: "n" },
      { tex: String.raw`\mu_0`, key: "mu0", unit: "H/m" },
      { tex: "m", key: "dipole", unit: "A·m²" },
      { tex: "a", key: "a", unit: "m" },
      { tex: "z_j", key: "z", unit: "m" },
      { tex: "B_r", key: "Br", unit: "T" },
      { tex: "V", key: "V", unit: "m³" },
    ],
  },
  charge: {
    tex: String.raw`Q = \frac{\Delta\Psi}{R}`,
    symbols: [{ tex: "Q", key: "Q", unit: "C" }, PSI, R_COIL],
  },
  period: {
    tex: String.raw`T = 4\sqrt{\frac{R}{g}}\,K\!\left(\sin\frac{\theta_0}{2}\right) + \frac{2\,l}{v_0}, \qquad v_0 = \sqrt{2gR\,(1 - \cos\theta_0)}`,
    symbols: [
      T_PERIOD,
      { tex: "R", key: "R_arc", unit: "m" },
      G,
      K_INTEGRAL,
      THETA0,
      { tex: "l", key: "l", unit: "m" },
      { tex: "v_0", key: "v0", unit: "m/s" },
    ],
  },
  brake: {
    tex: String.raw`\Delta E = \frac{1}{R}\int k(x)^2\,v(x)\,dx, \qquad v(x) = \sqrt{2g\,\bigl(h_0 - h(x)\bigr)}, \qquad k = \frac{d\Psi}{dx}`,
    symbols: [
      { tex: String.raw`\Delta E`, key: "dE", unit: "J" },
      R_COIL,
      { tex: "k", key: "coupling", unit: "V·s/m" },
      V,
      { tex: "x", key: "x", unit: "m" },
      G,
      { tex: "h_0", key: "h0", unit: "m" },
      { tex: "h(x)", key: "hx", unit: "m" },
      PSI,
    ],
  },
  energy_account: {
    tex: String.raw`\int U\,i\,dt = \int R\,i^2\,dt + W + \Delta E_{\mathrm{mech}} + \Delta\!\left(\tfrac12 L\, i^2\right)`,
    symbols: [
      { tex: "U", key: "U", unit: "V" },
      LC_I,
      R_COIL,
      { tex: "W", key: "W", unit: "J" },
      { tex: String.raw`E_{\mathrm{mech}}`, key: "Emech", unit: "J" },
      L_COIL,
    ],
  },
});
