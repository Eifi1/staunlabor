import { exhibitChecks } from "../check-types";
import cases from "./still.json";

export const CHECKS = exhibitChecks(cases, {
  vapour: {
    tex: String.raw`\begin{gathered} y\,P = x_1\,\gamma_1\,p_1(T) \\ w = 10.08\,\% \end{gathered}`,
    symbols: [
      { tex: "y", key: "still_y" },
      { tex: "P", key: "still_P", unit: "atm" },
      { tex: "x_1", key: "still_x" },
      { tex: String.raw`\gamma_1`, key: "still_gamma" },
      { tex: "p_1", key: "still_p1", unit: "atm" },
      { tex: "T", key: "still_T", unit: "°C" },
      { tex: "w", key: "still_w", unit: "%" },
    ],
  },
  thrice: {
    tex: String.raw`\begin{gathered} w_1 = 53.10\,\% \\ w_2 = 77.70\,\% \\ w_3 = 84.95\,\% \end{gathered}`,
    symbols: [{ tex: "w_1, w_2, w_3", key: "still_w3", unit: "%" }],
  },
  stop: {
    tex: String.raw`w_\mathrm{v}(w^*) = w^* = 95.63\,\%`,
    symbols: [
      { tex: String.raw`w_\mathrm{v}`, key: "still_wv", unit: "%" },
      { tex: "w^*", key: "still_wstar", unit: "%" },
    ],
  },
  coldest: {
    tex: String.raw`T(w^*) = 78.2\,^\circ\mathrm{C}`,
    symbols: [
      { tex: "T", key: "still_T", unit: "°C" },
      { tex: "w^*", key: "still_wstar", unit: "%" },
    ],
  },
  above: {
    tex: String.raw`w_\mathrm{v}(98.07\,\%) = 97.90\,\%`,
    symbols: [{ tex: String.raw`w_\mathrm{v}`, key: "still_wv", unit: "%" }],
  },
  alike: {
    tex: String.raw`\begin{gathered} \frac{w_6}{1 - w_6} = (2.385 \cdot 2.594)^{3} \cdot \tfrac{1}{9} \\ {} = 26.3 \end{gathered}`,
    symbols: [{ tex: "w_6", key: "still_w6" }],
  },
});
