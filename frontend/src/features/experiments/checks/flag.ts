import { exhibitChecks } from "../check-types";
import cases from "./flag.json";

const U = { tex: "U", key: "flag_U", unit: "m/s" };
const UC = { tex: "U_c", key: "flag_Uc", unit: "m/s" };
const L = { tex: "L", key: "flag_L", unit: "m" };
const B = { tex: "B", key: "flag_B", unit: "N·m" };
const M = { tex: "m", key: "flag_m", unit: "kg/m²" };
const RHO = { tex: String.raw`\rho`, key: "flag_rho", unit: "kg/m³" };
const K = { tex: "k", key: "flag_k", unit: "1/m" };
const F = { tex: "f", key: "flag_f", unit: "Hz" };

export const CHECKS = exhibitChecks(cases, {
  threshold: {
    tex: String.raw`U_c = \frac{2\pi}{L}\sqrt{B\left(\frac{1}{m} + \frac{\pi}{\rho L}\right)}`,
    symbols: [UC, L, B, M, RHO],
  },
  film: {
    tex: String.raw`U_c = \frac{U^*}{L}\sqrt{\frac{B}{m}}`,
    symbols: [UC, { tex: "U^*", key: "flag_Us" }, L, B, M],
  },
  film_beat: {
    tex: String.raw`f = \frac{\omega^*}{2\pi}\,\frac{U}{L}`,
    symbols: [F, { tex: String.raw`\omega^*`, key: "flag_ws" }, U, L],
  },
  paper_beat: {
    tex: String.raw`f = 0.53\,\frac{U}{L}`,
    symbols: [F, U, L],
  },
  least: {
    tex: String.raw`\begin{gathered} \min_V \frac{2\rho k\,(U - V)^2 + m\,k^2 V^2}{B\,k^4} \\[0.4em] {} = \left(\frac{U}{U_c}\right)^2 \end{gathered}`,
    symbols: [{ tex: "V", key: "flag_V", unit: "m/s" }, U, UC, RHO, K, M, B],
  },
  grown: {
    tex: String.raw`\begin{gathered} m\,\ddot\eta + B\,k^4\,\eta \\[0.4em] {} + \frac{2\rho}{k}\left(\frac{d}{dt} + i\,U k\right)^{2}\eta = 0 \end{gathered}`,
    symbols: [
      { tex: String.raw`\eta`, key: "flag_eta", unit: "m" },
      { tex: "t", key: "flag_t", unit: "s" },
      M,
      B,
      K,
      RHO,
      U,
    ],
  },
});
