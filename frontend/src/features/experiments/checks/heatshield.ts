import { exhibitChecks } from "../check-types";
import cases from "./heatshield.json";

const V = { tex: "V", key: "heatshield_V", unit: "m/s" };
const H = { tex: "H", key: "heatshield_H", unit: "m" };
const GAMMA = { tex: String.raw`\gamma`, key: "heatshield_gamma", unit: "rad" };
const G = { tex: "n", key: "heatshield_n" };

export const CHECKS = exhibitChecks(cases, {
  ball: {
    tex: String.raw`c_d = \frac{1}{A}\int 2\sin^2\!\delta\;\mathrm{d}A = 1`,
    symbols: [
      { tex: "c_d", key: "heatshield_cd" },
      { tex: String.raw`\delta`, key: "heatshield_delta", unit: "rad" },
      { tex: "A", key: "heatshield_A", unit: "m²" },
    ],
  },
  steep: {
    tex: String.raw`n = \frac{V^2 \sin\gamma}{2\,\mathrm{e}\,H\,g}, \quad V = 7800\ \text{m/s}`,
    symbols: [
      G,
      V,
      GAMMA,
      { tex: String.raw`\mathrm{e}`, key: "heatshield_e" },
      H,
      { tex: "g", key: "heatshield_g", unit: "m/s²" },
    ],
  },
  hottest: {
    tex: String.raw`v = V\,e^{-1/6} \approx 0.85\,V`,
    symbols: [{ tex: "v", key: "heatshield_v", unit: "m/s" }, V],
  },
  flow: {
    tex: String.raw`\begin{gathered} q = K\,\sqrt{\frac{p}{R}}\;\frac{v^2}{2}, \quad p = \rho\,v^2 \\ \rho = \frac{B \sin\gamma}{3H}, \quad v = V\,e^{-1/6} \end{gathered}`,
    symbols: [
      { tex: "q", key: "heatshield_q", unit: "W/m²" },
      { tex: "K", key: "heatshield_K", unit: "kg/(s·m¹·⁵·atm½)" },
      { tex: "p", key: "heatshield_p", unit: "atm" },
      { tex: "R", key: "heatshield_R", unit: "m" },
      { tex: String.raw`\rho`, key: "heatshield_rho", unit: "kg/m³" },
      { tex: "v", key: "heatshield_v", unit: "m/s" },
      { tex: "B", key: "heatshield_B", unit: "kg/m²" },
      H,
      GAMMA,
      V,
    ],
  },
  stardust: { tex: String.raw`n_{\max} \approx 34`, symbols: [{ tex: String.raw`n_{\max}`, key: "heatshield_n" }] },
  vostok: { tex: String.raw`n_{\max} \approx 8`, symbols: [{ tex: String.raw`n_{\max}`, key: "heatshield_n" }] },
});
