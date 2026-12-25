import { exhibitChecks } from "../check-types";
import cases from "./dance.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  charge: {
    tex: String.raw`q = \frac{2}{3}\,\pi^3 r^2 \sigma_0 = \frac{\pi^2}{6}\,4\pi r^2\,\sigma_0, \qquad \sigma_0 = \frac{Q}{A}`,
    symbols: [
      { tex: "q", key: "dance_q", unit: "C" },
      { tex: "r", key: "dance_r", unit: "m" },
      { tex: String.raw`\sigma_0`, key: "dance_sigma", unit: "C/m²" },
      { tex: "Q", key: "dance_Q", unit: "C" },
      { tex: "A", key: "dance_A", unit: "m²" },
    ],
  },
  lift: {
    tex: String.raw`c\,a^2 E_1^2\cdot 4\pi\varepsilon_0 = \tfrac43\,\pi\rho\,g\,a^3 \;\Longrightarrow\; E_1 = \sqrt{\frac{\rho\,g\,a}{3\,c\,\varepsilon_0}}, \qquad c = \zeta(3) + \tfrac16, \qquad Q_1 = \varepsilon_0 A\,E_1`,
    symbols: [
      { tex: "E_1", key: "dance_E1", unit: "V/m" },
      { tex: "c", key: "dance_c" },
      { tex: "a", key: "dance_r", unit: "m" },
      { tex: String.raw`\rho`, key: "dance_rho", unit: "kg/m³" },
      G,
      { tex: String.raw`\varepsilon_0`, key: "dance_eps0", unit: "F/m" },
      { tex: String.raw`\zeta(3)`, key: "dance_zeta" },
      { tex: "Q_1", key: "dance_Q1", unit: "C" },
      { tex: "A", key: "dance_A", unit: "m²" },
    ],
  },
  across: {
    tex: String.raw`s = \frac{v_\infty^2}{a}\,\ln\cosh\frac{a\,t}{v_\infty}, \qquad v_\infty = \sqrt{\frac{2\,m\,a}{\rho_L\,C_D\,\pi r^2}}, \qquad a = \frac{q\,E}{m} - g`,
    symbols: [
      { tex: "s", key: "dance_s", unit: "m" },
      { tex: "t", key: "dance_t", unit: "s" },
      { tex: String.raw`v_\infty`, key: "dance_vinf", unit: "m/s" },
      { tex: "a", key: "dance_accel", unit: "m/s²" },
      { tex: "m", key: "dance_m", unit: "kg" },
      { tex: String.raw`\rho_L`, key: "dance_rho_air", unit: "kg/m³" },
      { tex: "C_D", key: "dance_cd" },
      { tex: "q", key: "dance_q", unit: "C" },
      { tex: "E", key: "dance_E", unit: "V/m" },
      G,
    ],
  },
  current: {
    tex: String.raw`I = \frac{2q}{t_+ + t_-}, \quad t_\pm = \frac{v_{0\pm}}{a_\pm}\left(-1 + \sqrt{1 + \frac{2\,s\,a_\pm}{v_{0\pm}^2}}\right), \quad \tfrac12\,m\,v_{0+}^2 = \frac{\eta^2\left[(1 + \eta^2)\,q E s + (1 - \eta^2)\,m g s\right]}{1 - \eta^4}, \quad v_{0-} = \eta\,(v_{0+} + a_+ t_+), \quad a_\pm = \frac{q E}{m} \mp g`,
    symbols: [
      { tex: "I", key: "dance_I", unit: "A" },
      { tex: "q", key: "dance_q", unit: "C" },
      { tex: String.raw`t_\pm`, key: "dance_tpm", unit: "s" },
      { tex: String.raw`v_{0\pm}`, key: "dance_v0", unit: "m/s" },
      { tex: String.raw`a_\pm`, key: "dance_apm", unit: "m/s²" },
      { tex: "s", key: "dance_s", unit: "m" },
      { tex: String.raw`\eta`, key: "dance_eta" },
      { tex: "m", key: "dance_m", unit: "kg" },
      { tex: "E", key: "dance_E", unit: "V/m" },
      G,
    ],
  },
  stop: {
    tex: String.raw`q\,E_c\,s = \frac{1 - \eta^2}{1 + \eta^2}\,m\,g\,s, \qquad q = \frac23\,\pi^3 \varepsilon_0\,E_c\,r^2, \qquad Q_c = \varepsilon_0 A\,E_c`,
    symbols: [
      { tex: "E_c", key: "dance_Ec", unit: "V/m" },
      { tex: "q", key: "dance_q", unit: "C" },
      { tex: "s", key: "dance_s", unit: "m" },
      { tex: String.raw`\eta`, key: "dance_eta" },
      { tex: "m", key: "dance_m", unit: "kg" },
      G,
      { tex: "r", key: "dance_r", unit: "m" },
      { tex: String.raw`\varepsilon_0`, key: "dance_eps0", unit: "F/m" },
      { tex: "Q_c", key: "dance_Qc", unit: "C" },
      { tex: "A", key: "dance_A", unit: "m²" },
    ],
  },
});
