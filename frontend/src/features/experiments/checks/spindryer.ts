import { exhibitChecks } from "../check-types";
import cases from "./spindryer.json";

export const CHECKS = exhibitChecks(cases, {
  pull: {
    tex: String.raw`\begin{aligned} F &= m_u\,R\,\omega^2 \\ &= 0.5 \cdot 0.25 \cdot \left(\frac{2\pi \cdot 1400}{60}\right)^2 \end{aligned}`,
    symbols: [
      { tex: "F", key: "spindryer_F", unit: "N" },
      { tex: "m_u", key: "spindryer_mu", unit: "kg" },
      { tex: "R", key: "spindryer_R", unit: "m" },
      { tex: String.raw`\omega`, key: "spindryer_omega", unit: "rad/s" },
    ],
  },
  dry: {
    tex: String.raw`z = \frac{R\,\omega^2}{g} = 715`,
    symbols: [
      { tex: "z", key: "spindryer_z" },
      { tex: "R", key: "spindryer_R", unit: "m" },
      { tex: String.raw`\omega`, key: "spindryer_omega", unit: "rad/s" },
      { tex: "g", key: "spindryer_g", unit: "m/s²" },
    ],
  },
  own: {
    tex: String.raw`n = \frac{60}{2\pi} \sqrt{\frac{k}{m}} = \frac{60}{2\pi} \sqrt{\frac{10\,000}{40}}`,
    symbols: [
      { tex: "n", key: "spindryer_n", unit: "1/min" },
      { tex: "k", key: "spindryer_k", unit: "N/m" },
      { tex: "m", key: "spindryer_m", unit: "kg" },
    ],
  },
  swing: {
    tex: String.raw`\begin{aligned} X &= \frac{m_u R}{m} \\ &\quad\cdot \frac{r^2}{\sqrt{(1 - r^2)^2 + (2 \zeta r)^2}} \end{aligned}`,
    symbols: [
      { tex: "X", key: "spindryer_X", unit: "m" },
      { tex: "m_u", key: "spindryer_mu", unit: "kg" },
      { tex: "R", key: "spindryer_R", unit: "m" },
      { tex: "m", key: "spindryer_m", unit: "kg" },
      { tex: "r", key: "spindryer_r" },
      { tex: String.raw`\zeta`, key: "spindryer_zeta" },
    ],
  },
  share: {
    tex: String.raw`\begin{aligned} F_T &= m_u R\,\omega^2 \\ &\quad\cdot \sqrt{\frac{1 + (2 \zeta r)^2}{(1 - r^2)^2 + (2 \zeta r)^2}} \end{aligned}`,
    symbols: [
      { tex: "F_T", key: "spindryer_FT", unit: "N" },
      { tex: "m_u", key: "spindryer_mu", unit: "kg" },
      { tex: "R", key: "spindryer_R", unit: "m" },
      { tex: String.raw`\omega`, key: "spindryer_omega", unit: "rad/s" },
      { tex: "r", key: "spindryer_r" },
      { tex: String.raw`\zeta`, key: "spindryer_zeta" },
    ],
  },
  slip: {
    tex: String.raw`n = \frac{60}{2\pi} \sqrt{\frac{\mu\,W}{m_u R\,\sqrt{1 + \mu^2}}}`,
    symbols: [
      { tex: "n", key: "spindryer_n", unit: "1/min" },
      { tex: String.raw`\mu`, key: "spindryer_friction" },
      { tex: "W", key: "spindryer_W", unit: "N" },
      { tex: "m_u", key: "spindryer_mu", unit: "kg" },
      { tex: "R", key: "spindryer_R", unit: "m" },
    ],
  },
});
