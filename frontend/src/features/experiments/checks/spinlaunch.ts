import { exhibitChecks } from "../check-types";
import cases from "./spinlaunch.json";

const V = { tex: "v", key: "spinlaunch_v", unit: "m/s" };
const R = { tex: "R", key: "spinlaunch_R", unit: "m" };
const M = { tex: "m", key: "spinlaunch_m", unit: "kg" };
const LIMIT = { tex: "v_c", key: "spinlaunch_vc", unit: "m/s" };
const EARTH = { tex: "R_E", key: "spinlaunch_RE", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  weight: {
    tex: String.raw`\begin{gathered} \frac{a}{g} = \frac{v^2}{R\,g} \approx 16\,000 \\ v = 2800\ \text{m/s}, \quad R = 50\ \text{m} \end{gathered}`,
    symbols: [{ tex: "a", key: "spinlaunch_a", unit: "m/s²" }, { tex: "g", key: "spinlaunch_g", unit: "m/s²" }, V, R],
  },
  pull: {
    tex: String.raw`\begin{gathered} F = \frac{m\,v^2}{R} = 1.2291 \cdot 10^9\ \text{N} \\ m = 11\,200\ \text{kg}, \quad R = 45\ \text{m} \end{gathered}`,
    symbols: [{ tex: "F", key: "spinlaunch_F", unit: "N" }, M, V, R],
  },
  limit: {
    tex: String.raw`\begin{gathered} v_c = \sqrt{\frac{2\sigma}{S\rho}} \\ \sigma = 3.25\ \text{GPa}, \quad S = 2 \\ \rho = 970\ \text{kg/m}^3 \end{gathered}`,
    symbols: [
      LIMIT,
      { tex: String.raw`\sigma`, key: "spinlaunch_sigma", unit: "Pa" },
      { tex: "S", key: "spinlaunch_S" },
      { tex: String.raw`\rho`, key: "spinlaunch_rho", unit: "kg/m³" },
    ],
  },
  arm: {
    tex: String.raw`\begin{gathered} \frac{M}{m} = \sqrt{\pi}\;u\,e^{u^2} \operatorname{erf}(u) \\ u = \frac{v}{v_c} \end{gathered}`,
    symbols: [
      { tex: "M", key: "spinlaunch_M", unit: "kg" },
      M,
      { tex: "u", key: "spinlaunch_u" },
      { tex: String.raw`\operatorname{erf}`, key: "spinlaunch_erf" },
      V,
      LIMIT,
    ],
  },
  upwards: {
    tex: String.raw`h = \frac{v^2}{2g}, \quad v = 1771.78\ \text{m/s}`,
    symbols: [{ tex: "h", key: "spinlaunch_h", unit: "m" }, V, { tex: "g", key: "spinlaunch_g", unit: "m/s²" }],
  },
  ellipse: {
    tex: String.raw`\begin{gathered} E\,r^2 + GM\,r - \tfrac{1}{2}L^2 = 0 \\ E = \tfrac{1}{2}v^2 - \frac{GM}{R_E} \\ L = R_E\,v\cos\theta, \quad h = r - R_E \end{gathered}`,
    symbols: [
      { tex: "E", key: "spinlaunch_E", unit: "J/kg" },
      { tex: "r", key: "spinlaunch_r", unit: "m" },
      { tex: "GM", key: "spinlaunch_GM", unit: "m³/s²" },
      { tex: "L", key: "spinlaunch_L", unit: "m²/s" },
      V,
      EARTH,
      { tex: String.raw`\theta`, key: "spinlaunch_theta", unit: "rad" },
      { tex: "h", key: "spinlaunch_h", unit: "m" },
    ],
  },
});
