import { exhibitChecks } from "../check-types";
import cases from "./mayonnaise.json";

const SURFACE = { tex: "A", key: "mayonnaise_surface", unit: "m²" };
const OIL = { tex: "V", key: "mayonnaise_oil", unit: "m³" };
const DROP = { tex: "d", key: "mayonnaise_drop", unit: "m" };
const END = { tex: "D", key: "mayonnaise_end", unit: "m" };
const LOAD = { tex: String.raw`\Gamma`, key: "mayonnaise_load", unit: "g/m²" };
const PROTEIN = { tex: "m", key: "mayonnaise_protein", unit: "g" };
const TIME = { tex: "t", key: "mayonnaise_time" };
const STIFFNESS = { tex: "G", key: "mayonnaise_stiffness", unit: "Pa" };
const SHARE = { tex: String.raw`\varphi`, key: "mayonnaise_share" };
const OVER = { tex: String.raw`\varepsilon`, key: "mayonnaise_over" };
const TENSION = { tex: String.raw`\gamma`, key: "mayonnaise_tension", unit: "N/m" };
const RADIUS = { tex: "R", key: "mayonnaise_radius", unit: "m" };
const MOST = { tex: String.raw`V_{\max}`, key: "mayonnaise_most", unit: "mL" };

export const CHECKS = exhibitChecks(cases, {
  surface: {
    tex: String.raw`A = \frac{6V}{d} = \frac{6 \cdot 10^{-4}}{6 \cdot 10^{-6}}\ \text{m}^2`,
    symbols: [SURFACE, OIL, DROP],
  },
  coat: {
    tex: String.raw`\begin{gathered} D = \frac{6\,V\,\Gamma}{m} \\[4pt] = \frac{6 \cdot 1.5 \cdot 10^{-4} \cdot 0.002}{0.1586}\ \text{m} \end{gathered}`,
    symbols: [END, OIL, LOAD, PROTEIN],
  },
  merge: {
    tex: String.raw`\begin{gathered} \frac{\mathrm d d}{\mathrm d t} = \frac{d}{3}\left(1 - \frac{d}{D}\right) \\[4pt] t = 0 \ldots 3 \end{gathered}`,
    symbols: [DROP, TIME, END],
  },
  stiff: {
    tex: String.raw`\begin{gathered} G = \tfrac{3}{2}\,\varphi^{5/3}\,\varepsilon^{0.82}\,(\varphi + \varepsilon)\,\frac{\gamma}{R} \\[4pt] \varepsilon = \varphi - 0.64 \end{gathered}`,
    symbols: [STIFFNESS, SHARE, OVER, TENSION, RADIUS],
  },
  finer: {
    tex: String.raw`\frac{G(4.53\ \text{µm})}{G(6.85\ \text{µm})} = \left(\frac{6.85}{4.53}\right)^{1.10}`,
    symbols: [STIFFNESS],
  },
  ceiling: {
    tex: String.raw`V_{\max} = \frac{84}{16} \cdot 37\ \text{mL}`,
    symbols: [MOST],
  },
});
