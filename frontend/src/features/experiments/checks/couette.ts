import { exhibitChecks } from "../check-types";
import cases from "./couette.json";

export const CHECKS = exhibitChecks(cases, {
  profile: {
    tex: String.raw`v_\theta = A r + \frac{B}{r}, \quad A = \Omega_1\,\frac{\mu - \eta^2}{1 - \eta^2}, \quad B = \Omega_1 R_1^2\,\frac{1 - \mu}{1 - \eta^2}, \quad \mu = \frac{\Omega_2}{\Omega_1}, \quad \eta = \frac{R_1}{R_2}`,
    symbols: [
      { tex: String.raw`v_\theta`, key: "couette_v", unit: "m/s" },
      { tex: "r", key: "couette_r", unit: "m" },
      { tex: "A", key: "couette_A", unit: "1/s" },
      { tex: "B", key: "couette_B", unit: "m²/s" },
      { tex: String.raw`\Omega_1, \Omega_2`, key: "couette_Omega12", unit: "1/s" },
      { tex: "R_1, R_2", key: "couette_R12", unit: "m" },
      { tex: String.raw`\mu`, key: "couette_mu" },
      { tex: String.raw`\eta`, key: "couette_eta" },
    ],
  },
  rayleigh: {
    tex: String.raw`\Phi = \frac{1}{r^3}\,\frac{d}{dr}\,(r\,v_\theta)^2 \ge 0 \iff \mu \ge \eta^2, \qquad n_1 = \frac{n_2}{\eta^2} = \frac{1.92}{0.64}`,
    symbols: [
      { tex: String.raw`\Phi`, key: "couette_Phi", unit: "1/s²" },
      { tex: "r", key: "couette_r", unit: "m" },
      { tex: String.raw`v_\theta`, key: "couette_v", unit: "m/s" },
      { tex: String.raw`\mu`, key: "couette_mu" },
      { tex: String.raw`\eta`, key: "couette_eta" },
      { tex: "n_1, n_2", key: "couette_n12", unit: "1/min" },
    ],
  },
  counter: {
    tex: String.raw`\frac{r_n}{R_2} = \eta_0 = \eta\,\sqrt{\frac{1 + |\mu|}{\eta^2 + |\mu|}} = 0.8\,\sqrt{\frac{2}{1.64}}, \qquad \Phi = 4A\,\Omega(r) < 0 \ \text{for}\ r < r_n`,
    symbols: [
      { tex: "r_n", key: "couette_rn", unit: "m" },
      { tex: "R_2", key: "couette_R12", unit: "m" },
      { tex: String.raw`\eta_0`, key: "couette_eta0" },
      { tex: String.raw`\eta`, key: "couette_eta" },
      { tex: String.raw`\mu`, key: "couette_mu" },
      { tex: String.raw`\Phi`, key: "couette_Phi", unit: "1/s²" },
      { tex: "A", key: "couette_A", unit: "1/s" },
      { tex: String.raw`\Omega(r)`, key: "couette_Omega", unit: "1/s" },
    ],
  },
  wide_gap: {
    tex: String.raw`Re_{1,c} = \frac{1}{\alpha^2}\,\frac{(1 + \eta)^2}{2\eta\,\sqrt{(1 - \eta)(3 + \eta)}}, \quad \alpha = 0.1556, \qquad Re_1 = \frac{\Omega_1 R_1\,d}{\nu}`,
    symbols: [
      { tex: "Re_{1,c}", key: "couette_Rec" },
      { tex: String.raw`\alpha`, key: "couette_alpha" },
      { tex: String.raw`\eta`, key: "couette_eta" },
      { tex: "Re_1", key: "couette_Re1" },
      { tex: String.raw`\Omega_1`, key: "couette_Omega12", unit: "1/s" },
      { tex: "R_1", key: "couette_R12", unit: "m" },
      { tex: "d", key: "couette_d", unit: "m" },
      { tex: String.raw`\nu`, key: "couette_nu", unit: "m²/s" },
    ],
  },
  narrow_gap: {
    tex: String.raw`Ta = -\frac{2 A\,\Omega_1 R_2^4}{\nu^2}\,(1 - \eta)^4\,(1 + \mu), \qquad Ta_c = 1707.76\left[1 - 0.00761\left(\frac{1 - \mu}{1 + \mu}\right)^2\right]`,
    symbols: [
      { tex: "Ta", key: "couette_Ta" },
      { tex: "Ta_c", key: "couette_Tac" },
      { tex: "A", key: "couette_A", unit: "1/s" },
      { tex: String.raw`\Omega_1`, key: "couette_Omega12", unit: "1/s" },
      { tex: "R_2", key: "couette_R12", unit: "m" },
      { tex: String.raw`\nu`, key: "couette_nu", unit: "m²/s" },
      { tex: String.raw`\eta`, key: "couette_eta" },
      { tex: String.raw`\mu`, key: "couette_mu" },
    ],
  },
  ring_height: {
    tex: String.raw`h = \frac{\lambda}{2} = \frac{\pi\,d}{\alpha_c} = \frac{\pi \cdot 0.5\ \text{mm}}{3.117}`,
    symbols: [
      { tex: "h", key: "couette_h", unit: "mm" },
      { tex: String.raw`\lambda`, key: "couette_lambda", unit: "mm" },
      { tex: "d", key: "couette_d", unit: "mm" },
      { tex: String.raw`\alpha_c`, key: "couette_alphac" },
    ],
  },
});
