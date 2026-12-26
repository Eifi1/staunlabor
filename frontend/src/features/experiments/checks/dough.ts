import { exhibitChecks } from "../check-types";
import cases from "./dough.json";

const STRAIN = { tex: String.raw`\varepsilon`, key: "dough_strain" };
const STIFFENING = { tex: "m", key: "dough_m" };
const FRESH = { tex: "h_0", key: "dough_h0", unit: "µm" };

export const CHECKS = exhibitChecks(cases, {
  safe: {
    tex: String.raw`\frac{\mathrm{d}\ln\sigma}{\mathrm{d}\varepsilon} = m > 2`,
    symbols: [{ tex: String.raw`\sigma`, key: "dough_sigma", unit: "Pa" }, STRAIN, STIFFENING],
  },
  dissolved: {
    tex: String.raw`\begin{aligned} V &= 0.655\,V_w\,\frac{T}{T_0} \\ &= 0.655 \cdot 300 \cdot \frac{303.15}{273.15} \end{aligned}`,
    symbols: [
      { tex: "V", key: "dough_V", unit: "mL" },
      { tex: "V_w", key: "dough_Vw", unit: "mL" },
      { tex: "T", key: "dough_T", unit: "K" },
      { tex: "T_0", key: "dough_T0", unit: "K" },
    ],
  },
  share: {
    tex: String.raw`1 - \frac{0.9}{4} = 77.5\,\%`,
    symbols: [{ tex: "4", key: "dough_four" }],
  },
  sugar: {
    tex: String.raw`\begin{gathered} V = \frac{157.7}{0.7} \cdot 20 \\[4pt] m_z = \frac{V}{2\,V_m}\,M_z \end{gathered}`,
    symbols: [
      { tex: "V", key: "dough_Vmade", unit: "mL" },
      { tex: "m_z", key: "dough_mz", unit: "g" },
      { tex: "V_m", key: "dough_Vm", unit: "mL/mol" },
      { tex: "M_z", key: "dough_Mz", unit: "g/mol" },
    ],
  },
  wall: {
    tex: String.raw`\begin{gathered} \tfrac{4}{3}\pi r_0^3 = \frac{0.1}{100}\,\mathrm{mm^3} \\[4pt] h_0 = \frac{0.9/100}{2\pi r_0^2}\,\mathrm{mm^3} \end{gathered}`,
    symbols: [{ tex: "r_0", key: "dough_r0", unit: "mm" }, FRESH],
  },
  tear: {
    tex: String.raw`\begin{gathered} \frac{\mathrm{d}\varepsilon}{\mathrm{d}a} = X\,e^{-q(a - \varepsilon)} \\[4pt] q = \frac{2 - m}{p} \qquad X = 0.99^{1/p} \end{gathered}`,
    symbols: [
      { tex: "a", key: "dough_a" },
      STRAIN,
      { tex: "q", key: "dough_q" },
      { tex: "X", key: "dough_X" },
      STIFFENING,
      { tex: "p", key: "dough_p" },
    ],
  },
});
