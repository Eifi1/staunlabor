import { exhibitChecks } from "../check-types";
import cases from "./startrails.json";

const PHI = { tex: String.raw`\varphi`, key: "startrails_phi", unit: "°" };
const DELTA = { tex: String.raw`\delta`, key: "startrails_delta", unit: "°" };
const T = { tex: "T", key: "startrails_T", unit: "h" };
const OPEN = { tex: "t", key: "startrails_t", unit: "h" };

export const CHECKS = exhibitChecks(cases, {
  pole: {
    tex: String.raw`a_P = |\varphi|, \qquad \varphi = -35^\circ`,
    symbols: [{ tex: "a_P", key: "startrails_aP", unit: "°" }, PHI],
  },
  turn: {
    tex: String.raw`\begin{gathered} \theta = \frac{360^\circ}{T}\,t \\ T = 23.934\ \text{h}, \quad t = 3\ \text{h} \end{gathered}`,
    symbols: [{ tex: String.raw`\theta`, key: "startrails_theta", unit: "°" }, T, OPEN],
  },
  trail: {
    tex: String.raw`\begin{gathered} \ell = 15^\circ/\text{h} \cdot t\,\cos\delta \\ t = 2\ \text{h}, \quad \delta = 60^\circ \end{gathered}`,
    symbols: [{ tex: String.raw`\ell`, key: "startrails_ell", unit: "°" }, OPEN, DELTA],
  },
  vega: {
    tex: String.raw`\varphi_0 = 90^\circ - \delta, \quad \delta = 38^\circ\,47'`,
    symbols: [{ tex: String.raw`\varphi_0`, key: "startrails_phi0", unit: "°" }, DELTA],
  },
  tilt: {
    tex: String.raw`\psi = 90^\circ - \varphi, \qquad \varphi = 47^\circ`,
    symbols: [{ tex: String.raw`\psi`, key: "startrails_psi", unit: "°" }, PHI],
  },
  up: {
    tex: String.raw`\begin{gathered} \cos h_0 = -\tan\varphi\,\tan\delta \\ t_{\text{up}} = \frac{2 h_0}{360^\circ}\,T \end{gathered}`,
    symbols: [
      { tex: "h_0", key: "startrails_h0", unit: "°" },
      { tex: String.raw`t_{\text{up}}`, key: "startrails_tup", unit: "h" },
      PHI,
      DELTA,
      T,
    ],
  },
});
