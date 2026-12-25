import { exhibitChecks } from "../check-types";
import cases from "./earthbulge.json";

const F_FLAT = { tex: "f", key: "earthbulge_f" };
const A = { tex: "a", key: "earthbulge_a", unit: "m" };
const C = { tex: "c", key: "earthbulge_c", unit: "m" };
const E = { tex: "e", key: "earthbulge_e" };
const RHO = { tex: String.raw`\rho`, key: "earthbulge_rho", unit: "kg/m³" };
const BIG_G = { tex: "G", key: "earthbulge_G", unit: "m³/(kg·s²)" };
const OMEGA = { tex: String.raw`\Omega`, key: "earthbulge_Omega", unit: "rad/s" };

export const CHECKS = exhibitChecks(cases, {
  even: { tex: String.raw`c : a = 230 : 231, \quad f = 1 - \frac{c}{a}`, symbols: [F_FLAT, A, C] },
  centre: { tex: String.raw`c : a = 576 : 577, \quad f = 1 - \frac{c}{a}`, symbols: [F_FLAT, A, C] },
  fastest: {
    tex: String.raw`\begin{aligned} \frac{\Omega^2}{\pi G\rho} &= 0.449331 \\ T &= \frac{2\pi}{\Omega} \end{aligned}`,
    symbols: [OMEGA, BIG_G, RHO, { tex: "T", key: "earthbulge_T", unit: "h" }],
  },
  stretch: {
    tex: String.raw`\begin{aligned} e^2 &= 1 - \frac{c^2}{a^2} \\ f &= 1 - \sqrt{1 - e^2} \\ e &= 0.812670 \end{aligned}`,
    symbols: [E, F_FLAT, A, C],
  },
  weight: {
    tex: String.raw`1 - \frac{g_{\text{e}}}{g_{\text{p}}} = 1 - \frac{9.7805}{9.8322}`,
    symbols: [
      { tex: String.raw`g_{\text{e}}`, key: "earthbulge_ge", unit: "m/s²" },
      { tex: String.raw`g_{\text{p}}`, key: "earthbulge_gp", unit: "m/s²" },
    ],
  },
  saturn: {
    tex: String.raw`\begin{aligned} \kappa &= \frac{\frac{\Omega^2}{\pi G\rho} - h}{\frac{8f}{3} - h} \\ f &= 0.09796 \end{aligned}`,
    symbols: [
      { tex: String.raw`\kappa`, key: "earthbulge_kappa" },
      { tex: "h", key: "earthbulge_h" },
      F_FLAT,
      OMEGA,
      BIG_G,
      RHO,
    ],
  },
});
