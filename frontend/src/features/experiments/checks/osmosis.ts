import { exhibitChecks } from "../check-types";
import cases from "./osmosis.json";

export const CHECKS = exhibitChecks(cases, {
  glucose: {
    tex: String.raw`\begin{gathered} \Pi = 0.30 \cdot 0.08206 \cdot 310 \\ {} = 7.6\,\mathrm{atm} \end{gathered}`,
    symbols: [{ tex: String.raw`\Pi`, key: "osmosis_Pi", unit: "atm" }],
  },
  pfeffer: {
    tex: String.raw`\Pi = \tfrac{2}{3}\,\mathrm{atm}`,
    symbols: [{ tex: String.raw`\Pi`, key: "osmosis_Pi", unit: "atm" }],
  },
  saline: {
    tex: String.raw`c = 2 \cdot \frac{9}{58.44} = 0.308\,\mathrm{mol/L}`,
    symbols: [{ tex: "c", key: "osmosis_c", unit: "mol/L" }],
  },
  burst: {
    tex: String.raw`\begin{gathered} c_\mathrm{b} = c_\mathrm{i}\,\frac{1 - b}{v_\mathrm{b} - b} \\ v_\mathrm{b} = \frac{A^{3/2}}{6\sqrt{\pi}\,V} = 1.45 \end{gathered}`,
    symbols: [
      { tex: String.raw`c_\mathrm{b}`, key: "osmosis_cb", unit: "mol/L" },
      { tex: String.raw`c_\mathrm{i}`, key: "osmosis_ci", unit: "mol/L" },
      { tex: "b", key: "osmosis_b" },
      { tex: String.raw`v_\mathrm{b}`, key: "osmosis_vb" },
      { tex: "A", key: "osmosis_A", unit: "µm²" },
      { tex: "V", key: "osmosis_V", unit: "µm³" },
    ],
  },
  sea: {
    tex: String.raw`\Pi \approx 27\,\mathrm{atm}`,
    symbols: [{ tex: String.raw`\Pi`, key: "osmosis_Pi", unit: "atm" }],
  },
  halfday: {
    tex: String.raw`\begin{gathered} w^2(12\,\mathrm{h}) = \tfrac{1}{2}\left(w^2(0) + w^2(24\,\mathrm{h})\right) \\ 75.5\,\mathrm{g} \cdot (0.25 + w) = 94.7\,\mathrm{g} \end{gathered}`,
    symbols: [{ tex: "w", key: "osmosis_w" }],
  },
});
