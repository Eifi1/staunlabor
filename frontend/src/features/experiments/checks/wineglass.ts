import { exhibitChecks } from "../check-types";
import cases from "./wineglass.json";

const FILM = [
  { tex: String.raw`\bar v`, key: "wineglass_v", unit: "m/s" },
  { tex: String.raw`\rho`, key: "wineglass_rho", unit: "kg/m³" },
  { tex: "g", key: "wineglass_g", unit: "m/s²" },
  { tex: String.raw`\alpha`, key: "wineglass_alpha", unit: "°" },
  { tex: "h", key: "wineglass_h", unit: "m" },
  { tex: String.raw`\mu`, key: "wineglass_mu", unit: "Pa·s" },
];
const PULL = { tex: String.raw`\tau`, key: "wineglass_tau", unit: "Pa" };

export const CHECKS = exhibitChecks(cases, {
  lid: {
    tex: String.raw`\begin{gathered}\bar v = -\frac{\rho g \sin\alpha\,h^2}{3\mu}\\ \rho = 981.3\ \text{kg/m}^3,\ \alpha = 45^\circ\\ h = 30\ \mu\text{m},\ \mu = 1.529\ \text{mPa·s}\end{gathered}`,
    symbols: FILM,
  },
  film: {
    tex: String.raw`\begin{gathered}\bar v = \frac{\tau h}{2\mu} - \frac{\rho g \sin\alpha\,h^2}{3\mu}\\ \tau = 0.2051\ \text{Pa}\end{gathered}`,
    symbols: [...FILM, PULL],
  },
  skin: {
    tex: String.raw`\tau_0 = \frac{\rho g \sin\alpha\,h}{2} \approx 100\ \text{mPa}`,
    symbols: [{ tex: String.raw`\tau_0`, key: "wineglass_tau0", unit: "Pa" }, ...FILM.slice(1, 5)],
  },
  tension: {
    tex: String.raw`\gamma(w = 0.111) = 46.03\ \text{mN/m}`,
    symbols: [
      { tex: String.raw`\gamma`, key: "wineglass_gamma", unit: "N/m" },
      { tex: "w", key: "wineglass_w" },
    ],
  },
  evaporation: {
    tex: String.raw`F = \frac{0.021\ \text{g}}{60\ \text{s} \cdot 10\ \text{cm}^2}`,
    symbols: [{ tex: "F", key: "wineglass_F", unit: "kg/(m²·s)" }],
  },
  spacing: {
    tex: String.raw`\lambda = \frac{2\pi}{0.697}\,R, \quad R = 1.5\ \text{mm}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "wineglass_lambda", unit: "m" },
      { tex: "R", key: "wineglass_R", unit: "m" },
    ],
  },
});
