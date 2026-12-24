import { exhibitChecks } from "../check-types";
import cases from "./tugofwar.json";

export const CHECKS = exhibitChecks(cases, {
  meet: {
    tex: String.raw`s_1 = D\,\frac{m_2}{m_1 + m_2}`,
    symbols: [
      { tex: "s_1", key: "tugofwar_s1", unit: "m" },
      { tex: "D", key: "tugofwar_D", unit: "m" },
      { tex: "m_1, m_2", key: "tugofwar_m", unit: "kg" },
    ],
  },
  waist: {
    tex: String.raw`s_1 = \frac{D}{2} \qquad (m_1 = m_2)`,
    symbols: [
      { tex: "s_1", key: "tugofwar_s1", unit: "m" },
      { tex: "D", key: "tugofwar_D", unit: "m" },
      { tex: "m_1, m_2", key: "tugofwar_m", unit: "kg" },
    ],
  },
  speeds: {
    tex: String.raw`\frac{v_2}{v_1} = \frac{m_1}{m_2}`,
    symbols: [
      { tex: "v_1, v_2", key: "tugofwar_v", unit: "m/s" },
      { tex: "m_1, m_2", key: "tugofwar_m", unit: "kg" },
    ],
  },
  energies: {
    tex: String.raw`\frac{E_2}{E_1} = \frac{m_1}{m_2}`,
    symbols: [
      { tex: "E_1, E_2", key: "tugofwar_E", unit: "J" },
      { tex: "m_1, m_2", key: "tugofwar_m", unit: "kg" },
    ],
  },
  grip: {
    tex: String.raw`F_\text{max} = \mu_\text{s}\,m_2\,g`,
    symbols: [
      { tex: String.raw`F_\text{max}`, key: "tugofwar_Fmax", unit: "N" },
      { tex: String.raw`\mu_\text{s}`, key: "tugofwar_mus" },
      { tex: "m_1, m_2", key: "tugofwar_m", unit: "kg" },
      { tex: "g", key: "tugofwar_g", unit: "m/s²" },
    ],
  },
  shoes: {
    tex: String.raw`\begin{aligned} T &= \sqrt{\frac{2\,D}{a_2}} \\ a_2 &= \frac{F}{m_2} - \mu_\text{k}\,g \end{aligned}`,
    symbols: [
      { tex: "T", key: "tugofwar_T", unit: "s" },
      { tex: "D", key: "tugofwar_D", unit: "m" },
      { tex: "a_2", key: "tugofwar_a2", unit: "m/s²" },
      { tex: "F", key: "tugofwar_F", unit: "N" },
      { tex: "m_1, m_2", key: "tugofwar_m", unit: "kg" },
      { tex: String.raw`\mu_\text{k}`, key: "tugofwar_muk" },
      { tex: "g", key: "tugofwar_g", unit: "m/s²" },
    ],
  },
});
