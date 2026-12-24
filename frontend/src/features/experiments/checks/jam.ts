import { exhibitChecks } from "../check-types";
import cases from "./jam.json";

export const CHECKS = exhibitChecks(cases, {
  edge: {
    tex: String.raw`\varrho_c = \frac{1}{v_{\max} + 1} = \frac{1}{5 + 1} = \frac{20}{120}`,
    symbols: [
      { tex: String.raw`\varrho_c`, key: "jam_rhoc" },
      { tex: String.raw`v_{\max}`, key: "jam_vmax" },
    ],
  },
  crowded: {
    tex: String.raw`\begin{gathered} J = \min(\varrho\, v_{\max},\; 1 - \varrho) \\ = \min\!\left(\tfrac{5}{3},\, \tfrac{2}{3}\right) \cdot 3600\ \tfrac{1}{\text{h}} \end{gathered}`,
    symbols: [
      { tex: "J", key: "jam_J", unit: "1/h" },
      { tex: String.raw`\varrho`, key: "jam_rho" },
      { tex: String.raw`v_{\max}`, key: "jam_vmax" },
    ],
  },
  coasting: {
    tex: String.raw`\begin{gathered} \bar v = v_{\max} - p = 5 - 0.5 = 4.5 \\ \approx\; 120\ \text{km/h} \end{gathered}`,
    symbols: [
      { tex: String.raw`\bar v`, key: "jam_vbar" },
      { tex: String.raw`v_{\max}`, key: "jam_vmax" },
      { tex: "p", key: "jam_p" },
    ],
  },
  exact: {
    tex: String.raw`\begin{gathered} \small J = \frac{1 - \sqrt{1 - 4 (1 - p) \varrho (1 - \varrho)}}{2} \\ = \frac{1 - \sqrt{0.5}}{2} \cdot 3600\ \tfrac{1}{\text{h}} \end{gathered}`,
    symbols: [
      { tex: "J", key: "jam_J", unit: "1/h" },
      { tex: "p", key: "jam_p" },
      { tex: String.raw`\varrho`, key: "jam_rho" },
    ],
  },
  stop: {
    tex: String.raw`w = \frac{\ell}{\tau} = \frac{7.5\ \text{m}}{1\ \text{s}} = 27\ \text{km/h}`,
    symbols: [
      { tex: "w", key: "jam_w", unit: "km/h" },
      { tex: String.raw`\ell`, key: "jam_l", unit: "m" },
      { tex: String.raw`\tau`, key: "jam_tau", unit: "s" },
    ],
  },
  ring: {
    tex: String.raw`\begin{gathered} w = (1 - p)\,\frac{\ell}{\tau} \\ = 0.7 \cdot 27\ \text{km/h} \;\approx\; 20\ \text{km/h} \end{gathered}`,
    symbols: [
      { tex: "w", key: "jam_w", unit: "km/h" },
      { tex: "p", key: "jam_p" },
      { tex: String.raw`\ell`, key: "jam_l", unit: "m" },
      { tex: String.raw`\tau`, key: "jam_tau", unit: "s" },
    ],
  },
});
