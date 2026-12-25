import { exhibitChecks } from "../check-types";
import cases from "./birdwire.json";

export const CHECKS = exhibitChecks(cases, {
  feet: {
    tex: String.raw`\begin{gathered} U_\mathrm{f} = U_\ell\,\frac{d}{\ell} \\ U_\ell = 1000\ \text{V},\ \ell = 10\ \text{km} \end{gathered}`,
    symbols: [
      { tex: String.raw`U_\mathrm{f}`, key: "birdwire_U_f", unit: "V" },
      { tex: String.raw`U_\ell`, key: "birdwire_U_l", unit: "V" },
      { tex: "d", key: "birdwire_d", unit: "m" },
      { tex: String.raw`\ell`, key: "birdwire_l", unit: "m" },
    ],
  },
  full_load: {
    tex: String.raw`U_\mathrm{f} = I\,R'\,d`,
    symbols: [
      { tex: String.raw`U_\mathrm{f}`, key: "birdwire_U_f", unit: "V" },
      { tex: "I", key: "birdwire_I", unit: "A" },
      { tex: "R'", key: "birdwire_R_line", unit: "Ω/km" },
      { tex: "d", key: "birdwire_d", unit: "km" },
    ],
  },
  hen: {
    tex: String.raw`I_\mathrm{b} = \frac{R_\mathrm{w}}{R_\mathrm{b} + R_\mathrm{w}}\,I`,
    symbols: [
      { tex: String.raw`I_\mathrm{b}`, key: "birdwire_I_b", unit: "A" },
      { tex: String.raw`R_\mathrm{w}`, key: "birdwire_R_w", unit: "Ω" },
      { tex: String.raw`R_\mathrm{b}`, key: "birdwire_R_b", unit: "Ω" },
      { tex: "I", key: "birdwire_I", unit: "A" },
    ],
  },
  charging: {
    tex: String.raw`I_\mathrm{c} = 2\pi f\,C\,U_\mathrm{E}`,
    symbols: [
      { tex: String.raw`I_\mathrm{c}`, key: "birdwire_I_c", unit: "A" },
      { tex: "f", key: "birdwire_f", unit: "Hz" },
      { tex: "C", key: "birdwire_C", unit: "F" },
      { tex: String.raw`U_\mathrm{E}`, key: "birdwire_U_E", unit: "V" },
    ],
  },
  eagle: {
    tex: String.raw`\begin{gathered} R_\mathrm{b} = \frac{280\ \text{V}}{6.3\ \text{mA}} \\ I_\mathrm{b} = \frac{U_\mathrm{E}}{R_\mathrm{b}} \end{gathered}`,
    symbols: [
      { tex: String.raw`I_\mathrm{b}`, key: "birdwire_I_b", unit: "A" },
      { tex: String.raw`U_\mathrm{E}`, key: "birdwire_U_E", unit: "V" },
      { tex: String.raw`R_\mathrm{b}`, key: "birdwire_R_b", unit: "Ω" },
    ],
  },
  phases: {
    tex: String.raw`\begin{gathered} u_1 = \hat u\,\sin\varphi \\ u_2 = \hat u\,\sin(\varphi - 120^\circ) \\ U_\mathrm{E} = U\,\frac{\text{eff}(u_1)}{\text{eff}(u_1 - u_2)} \end{gathered}`,
    symbols: [
      { tex: String.raw`u_1,\ u_2`, key: "birdwire_u", unit: "V" },
      { tex: String.raw`\hat u`, key: "birdwire_u_hat", unit: "V" },
      { tex: String.raw`\varphi`, key: "birdwire_phi", unit: "°" },
      { tex: String.raw`U_\mathrm{E}`, key: "birdwire_U_E", unit: "V" },
      { tex: "U", key: "birdwire_U", unit: "V" },
      { tex: String.raw`\text{eff}`, key: "birdwire_eff" },
    ],
  },
});
