import { exhibitChecks, type CheckFormula, type CheckSymbol } from "../check-types";
import cases from "./resonance.json";
import { FREQ, G, TIME } from "./symbols";

const ROD_EI: CheckSymbol = { tex: "EI", key: "rod_EI", unit: "N·m²" };
const ROD_B: CheckSymbol = { tex: "B", key: "rod_B" };
const ROD_OMEGA: CheckSymbol = { tex: String.raw`\omega`, key: "rod_omega", unit: "1/s" };
const ROD_ZETA: CheckSymbol = { tex: String.raw`\zeta`, key: "rod_zeta" };
const ROD_STEADY: CheckFormula = {
  tex: String.raw`w = \frac{\Gamma\,\Omega^2 Y}{\sqrt{(\omega^2 - \Omega^2)^2 + (2\zeta\omega\Omega)^2}}, \qquad \Gamma = \frac{\int_0^1 \varphi\,d\xi}{\int_0^1 \varphi^2\,d\xi}`,
  symbols: [
    { tex: "w", key: "rod_w", unit: "m" },
    { tex: String.raw`\Gamma`, key: "rod_Gamma" },
    { tex: String.raw`\Omega`, key: "rod_Omega", unit: "1/s" },
    { tex: "Y", key: "rod_Y", unit: "m" },
    ROD_OMEGA,
    ROD_ZETA,
    { tex: String.raw`\varphi`, key: "rod_phi" },
    { tex: String.raw`\xi`, key: "rod_xi" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  tone: {
    tex: String.raw`f = \frac{1}{2\pi}\,\frac{(\beta_1 L)^2}{L^2}\sqrt{\frac{EI}{\mu}}\,\sqrt{1 - \frac{q}{q_c}}, \qquad q = \frac{\mu g L^3}{EI}, \qquad q_c = \frac{9B^2}{4}`,
    symbols: [
      FREQ,
      { tex: String.raw`\beta_1 L`, key: "rod_beta" },
      { tex: "L", key: "rod_L", unit: "m" },
      ROD_EI,
      { tex: String.raw`\mu`, key: "rod_mu", unit: "kg/m" },
      { tex: "q", key: "rod_load" },
      G,
      { tex: "q_c", key: "rod_qc" },
      ROD_B,
    ],
  },
  buckling: {
    tex: String.raw`h_c = \left(\frac{9B^2}{4}\,\frac{EI}{\rho g A}\right)^{1/3}`,
    symbols: [
      { tex: "h_c", key: "rod_hc", unit: "m" },
      ROD_B,
      ROD_EI,
      { tex: String.raw`\rho`, key: "rod_rho", unit: "kg/m³" },
      G,
      { tex: "A", key: "rod_A", unit: "m²" },
    ],
  },
  in_step: ROD_STEADY,
  neighbour: ROD_STEADY,
  growth: {
    tex: String.raw`q = X\left[-\cos\omega t + e^{-\zeta\omega t}\left(\cos\omega_1 t + \frac{\zeta\omega}{\omega_1}\sin\omega_1 t\right)\right], \qquad \omega_1 = \omega\sqrt{1 - \zeta^2}, \qquad \sqrt{q^2 + (\dot q/\omega)^2} = \left(1 - e^{-1}\right) X`,
    symbols: [
      { tex: "q", key: "rod_tip", unit: "m" },
      { tex: "X", key: "rod_X", unit: "m" },
      ROD_OMEGA,
      TIME,
      ROD_ZETA,
      { tex: String.raw`\omega_1`, key: "rod_omega1", unit: "1/s" },
    ],
  },
});
