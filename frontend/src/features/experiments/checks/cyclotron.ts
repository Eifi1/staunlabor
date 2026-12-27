import { exhibitChecks } from "../check-types";
import cases from "./cyclotron.json";

export const CHECKS = exhibitChecks(cases, {
  wave: {
    tex: String.raw`\begin{gathered} \lambda = \frac{c}{f_0} = \frac{2\pi\,m\,c}{q\,B} \\ B = 0.525\ \text{T} \end{gathered}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "cyclotron_lambda", unit: "m" },
      { tex: "c", key: "cyclotron_c", unit: "m/s" },
      { tex: "f_0", key: "cyclotron_f0", unit: "1/s" },
      { tex: "m", key: "cyclotron_m", unit: "kg" },
      { tex: "q", key: "cyclotron_q", unit: "C" },
      { tex: "B", key: "cyclotron_B", unit: "T" },
    ],
  },
  edge: {
    tex: String.raw`\begin{gathered} E = \frac{q^2 B^2 r^2}{2\,m} \\ B = 0.525\ \text{T}, \quad r = 0.115\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "E", key: "cyclotron_E", unit: "J" },
      { tex: "q", key: "cyclotron_q", unit: "C" },
      { tex: "B", key: "cyclotron_B", unit: "T" },
      { tex: "r", key: "cyclotron_r", unit: "m" },
      { tex: "m", key: "cyclotron_m", unit: "kg" },
    ],
  },
  slower: {
    tex: String.raw`\left(\frac{1}{2\pi f}\right)^{2} = \left(\frac{m}{q\,B}\right)^{2} + \left(\frac{r}{c}\right)^{2}`,
    symbols: [
      { tex: "f", key: "cyclotron_f", unit: "1/s" },
      { tex: "m", key: "cyclotron_m", unit: "kg" },
      { tex: "q", key: "cyclotron_q", unit: "C" },
      { tex: "B", key: "cyclotron_B", unit: "T" },
      { tex: "r", key: "cyclotron_r", unit: "m" },
      { tex: "c", key: "cyclotron_c", unit: "m/s" },
    ],
  },
  injected: {
    tex: String.raw`\begin{gathered} \frac{v}{c} = \sqrt{1 - \frac{1}{\gamma^2}} \\ \gamma = 1 + \frac{E}{m c^2}, \quad E = 72\ \text{MeV} \end{gathered}`,
    symbols: [
      { tex: "v", key: "cyclotron_v", unit: "m/s" },
      { tex: "c", key: "cyclotron_c", unit: "m/s" },
      { tex: String.raw`\gamma`, key: "cyclotron_gamma" },
      { tex: "E", key: "cyclotron_E", unit: "J" },
      { tex: "m", key: "cyclotron_m", unit: "kg" },
    ],
  },
  ring: {
    tex: String.raw`\begin{gathered} \frac{v_2}{v_1} = \frac{r_2}{r_1} \\ r_1 = 2.1\ \text{m}, \quad r_2 = 4.5\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "v_1, v_2", key: "cyclotron_v12", unit: "m/s" },
      { tex: "r_1, r_2", key: "cyclotron_r12", unit: "m" },
    ],
  },
  ceiling: {
    tex: String.raw`\begin{gathered} E_\text{max} = \sqrt{\frac{2\,q\,U\,m\,c^2}{\pi}} \\ U = 10\ \text{kV} \end{gathered}`,
    symbols: [
      { tex: String.raw`E_\text{max}`, key: "cyclotron_Emax", unit: "J" },
      { tex: "q", key: "cyclotron_q", unit: "C" },
      { tex: "U", key: "cyclotron_U", unit: "V" },
      { tex: "m", key: "cyclotron_m", unit: "kg" },
      { tex: "c", key: "cyclotron_c", unit: "m/s" },
    ],
  },
});
