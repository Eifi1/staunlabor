import { exhibitChecks } from "../check-types";
import cases from "./mousefall.json";

const END = { tex: String.raw`v_\mathrm{e}`, key: "mousefall_ve", unit: "m/s" };
const MASS = { tex: "m", key: "mousefall_m", unit: "kg" };
const G = { tex: "g", key: "mousefall_g", unit: "m/s²" };
const DEPTH = { tex: "h", key: "mousefall_h", unit: "m" };
const TIME = { tex: "t", key: "mousefall_t", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  diver: {
    tex: String.raw`t = \frac{v_\mathrm{e}}{g}\,\operatorname{arcosh} e^{g h/v_\mathrm{e}^2}`,
    symbols: [TIME, END, G, DEPTH],
  },
  head_first: {
    tex: String.raw`v_\mathrm{e} = \sqrt{\frac{2\,m\,g}{\rho\,C A}}`,
    symbols: [
      END,
      MASS,
      G,
      { tex: String.raw`\rho`, key: "mousefall_rho", unit: "kg/m³" },
      { tex: "C", key: "mousefall_C" },
      { tex: "A", key: "mousefall_A", unit: "m²" },
    ],
  },
  haldane: {
    tex: String.raw`\frac{v_\mathrm{e}^2(1000\,m)}{v_\mathrm{e}^2(m)} = \frac{1000}{100}`,
    symbols: [END, MASS],
  },
  mouse_mph: {
    tex: String.raw`v_\mathrm{e} = v_\mathrm{M}\left(\frac{m}{m_\mathrm{M}}\right)^{1/6}`,
    symbols: [
      END,
      { tex: String.raw`v_\mathrm{M}`, key: "mousefall_vM", unit: "m/s" },
      MASS,
      { tex: String.raw`m_\mathrm{M}`, key: "mousefall_mM", unit: "kg" },
    ],
  },
  tenth_floor: {
    tex: String.raw`\begin{gathered} h = \frac{v_\mathrm{e}^2}{g}\,\ln\cosh\frac{g\,t}{v_\mathrm{e}} \\ v = v_\mathrm{e}\,\tanh\frac{g\,t}{v_\mathrm{e}} \end{gathered}`,
    symbols: [DEPTH, END, G, TIME, { tex: "v", key: "mousefall_v", unit: "m/s" }],
  },
  energy: {
    tex: String.raw`\frac{e_\mathrm{P}}{e_\mathrm{m}} = \left(\frac{m_\mathrm{P}}{m_\mathrm{m}}\right)^{1/3}`,
    symbols: [
      { tex: String.raw`e_\mathrm{P},\ e_\mathrm{m}`, key: "mousefall_e", unit: "J/kg" },
      { tex: String.raw`m_\mathrm{P},\ m_\mathrm{m}`, key: "mousefall_mm", unit: "kg" },
    ],
  },
});
