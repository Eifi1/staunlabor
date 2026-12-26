import { exhibitChecks } from "../check-types";
import cases from "./rainwindow.json";

const FRONT = { tex: String.raw`\theta_\mathrm{a}`, key: "rainwindow_front", unit: "°" };
const BACK = { tex: String.raw`\theta_\mathrm{r}`, key: "rainwindow_back", unit: "°" };
const V = { tex: "V", key: "rainwindow_V", unit: "m³" };
const RHO = { tex: String.raw`\varrho`, key: "rainwindow_rho", unit: "kg/m³" };
const G = { tex: "g", key: "rainwindow_g", unit: "m/s²" };
const GAMMA = { tex: String.raw`\gamma`, key: "rainwindow_gamma", unit: "N/m" };
const W = { tex: "w", key: "rainwindow_w", unit: "m" };
const H = { tex: "H", key: "rainwindow_H", unit: "N" };
const ALPHA = { tex: String.raw`\alpha`, key: "rainwindow_alpha", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  dussan: {
    tex: String.raw`\begin{gathered} V^{2/3}\,\frac{\varrho\,g}{\gamma} = \left(\tfrac{24}{\pi}\right)^{1/3} (\cos\theta_\mathrm{r} - c) \\ \cdot\;\frac{(1 + c)^{1/2}}{(2 + c)^{1/3}\,(1 - c)^{1/6}} \\ c = \cos\theta_\mathrm{a} \end{gathered}`,
    symbols: [V, RHO, G, GAMMA, BACK, FRONT],
  },
  friction: {
    tex: String.raw`\frac{H}{w} = 8.0\ \text{mN/m}`,
    symbols: [H, W],
  },
  width: {
    tex: String.raw`\begin{gathered} V = \tfrac{\pi}{3}\,r^3\,(2 + \cos\theta) \\ \cdot\;(1 - \cos\theta)^2 \\ w = 2\,r\sin\theta \end{gathered}`,
    symbols: [
      V,
      { tex: "r", key: "rainwindow_r", unit: "m" },
      { tex: String.raw`\theta`, key: "rainwindow_theta", unit: "°" },
      W,
    ],
  },
  tilt: {
    tex: String.raw`\sin\alpha = \frac{H}{\varrho\,g\,V}`,
    symbols: [ALPHA, H, RHO, G, V],
  },
  steady: {
    tex: String.raw`U = \frac{\varrho\,g\,V\sin\alpha - H}{\beta\,w\,\eta}`,
    symbols: [
      { tex: "U", key: "rainwindow_U", unit: "m/s" },
      RHO,
      G,
      V,
      ALPHA,
      H,
      { tex: String.raw`\beta`, key: "rainwindow_beta" },
      W,
      { tex: String.raw`\eta`, key: "rainwindow_eta", unit: "Pa·s" },
    ],
  },
  sweep: {
    tex: String.raw`w^2 = w_0^2 + \frac{2\,s\,y}{3\,f}`,
    symbols: [
      W,
      { tex: "w_0", key: "rainwindow_w0", unit: "m" },
      { tex: "s", key: "rainwindow_s", unit: "m" },
      { tex: "y", key: "rainwindow_y", unit: "m" },
      { tex: "f", key: "rainwindow_f" },
    ],
  },
});
