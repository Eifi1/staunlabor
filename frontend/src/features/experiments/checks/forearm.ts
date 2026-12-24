import { exhibitChecks } from "../check-types";
import cases from "./forearm.json";

export const CHECKS = exhibitChecks(cases, {
  book: {
    tex: String.raw`F = \frac{(m\,L + m_\mathrm{A}\,c)\,g}{a}`,
    symbols: [
      { tex: "F", key: "forearm_F", unit: "N" },
      { tex: "m", key: "forearm_m", unit: "kg" },
      { tex: "L", key: "forearm_L", unit: "m" },
      { tex: String.raw`m_\mathrm{A}`, key: "forearm_mA", unit: "kg" },
      { tex: "c", key: "forearm_c", unit: "m" },
      { tex: "g", key: "forearm_g", unit: "m/s²" },
      { tex: "a", key: "forearm_a", unit: "m" },
    ],
  },
  joint: {
    tex: String.raw`F_\mathrm{G} = F - (m + m_\mathrm{A})\,g`,
    symbols: [
      { tex: String.raw`F_\mathrm{G}`, key: "forearm_FG", unit: "N" },
      { tex: "F", key: "forearm_F", unit: "N" },
      { tex: "m", key: "forearm_m", unit: "kg" },
      { tex: String.raw`m_\mathrm{A}`, key: "forearm_mA", unit: "kg" },
      { tex: "g", key: "forearm_g", unit: "m/s²" },
    ],
  },
  lifter: {
    tex: String.raw`F = \frac{m\,g\,L}{a}`,
    symbols: [
      { tex: "F", key: "forearm_F", unit: "N" },
      { tex: "m", key: "forearm_m", unit: "kg" },
      { tex: "g", key: "forearm_g", unit: "m/s²" },
      { tex: "L", key: "forearm_L", unit: "m" },
      { tex: "a", key: "forearm_a", unit: "m" },
    ],
  },
  varies: {
    tex: String.raw`\frac{r_\mathrm{max} - r_\mathrm{min}}{r_\mathrm{max}}`,
    symbols: [
      { tex: String.raw`r_\mathrm{max}`, key: "forearm_rmax", unit: "m" },
      { tex: String.raw`r_\mathrm{min}`, key: "forearm_rmin", unit: "m" },
    ],
  },
  peak: {
    tex: String.raw`\cos\theta = \frac{a}{h} \;\Rightarrow\; r = a`,
    symbols: [
      { tex: String.raw`\theta`, key: "forearm_theta", unit: "°" },
      { tex: "a", key: "forearm_a", unit: "m" },
      { tex: "h", key: "forearm_h", unit: "m" },
      { tex: "r", key: "forearm_r", unit: "m" },
    ],
  },
  work: {
    tex: String.raw`W = \frac{F_{30} + F_{150}}{2}\,(\ell_{150} - \ell_{30})`,
    symbols: [
      { tex: "W", key: "forearm_W", unit: "J" },
      { tex: String.raw`F_{30},\ F_{150}`, key: "forearm_F2", unit: "N" },
      { tex: String.raw`\ell_{30},\ \ell_{150}`, key: "forearm_l2", unit: "m" },
    ],
  },
});
