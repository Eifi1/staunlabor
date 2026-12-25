import { exhibitChecks } from "../check-types";
import cases from "./siphon.json";

export const CHECKS = exhibitChecks(cases, {
  free: {
    tex: String.raw`v_0 = \sqrt{2\,g\,h}`,
    symbols: [
      { tex: "v_0", key: "siphon_v0", unit: "m/s" },
      { tex: "g", key: "siphon_g", unit: "m/s²" },
      { tex: "h", key: "siphon_h", unit: "m" },
    ],
  },
  metered: {
    tex: String.raw`\begin{gathered} Q = \frac{\pi D^2}{4}\,v, \\[0.4em] g\,h = \frac{v^2}{2}\left(1 + f\,\frac{L}{D}\right) \end{gathered}`,
    symbols: [
      { tex: "Q", key: "siphon_Q", unit: "m³/s" },
      { tex: "D", key: "siphon_D", unit: "m" },
      { tex: "v", key: "siphon_v", unit: "m/s" },
      { tex: "g", key: "siphon_g", unit: "m/s²" },
      { tex: "h", key: "siphon_h", unit: "m" },
      { tex: "f", key: "siphon_f" },
      { tex: "L", key: "siphon_L", unit: "m" },
    ],
  },
  highest: {
    tex: String.raw`H_{\max} = \frac{p_0 - p_v}{\rho\,g}`,
    symbols: [
      { tex: String.raw`H_{\max}`, key: "siphon_Hmax", unit: "m" },
      { tex: "p_0", key: "siphon_p0", unit: "Pa" },
      { tex: "p_v", key: "siphon_pv", unit: "Pa" },
      { tex: String.raw`\rho`, key: "siphon_rho", unit: "kg/m³" },
      { tex: "g", key: "siphon_g", unit: "m/s²" },
    ],
  },
  waterfall: {
    tex: String.raw`\begin{gathered} p_0(z) = p_v + \rho\,g\,H \\[0.4em] {} + \frac{\rho\,v^2}{2}\left(1 + f\,\frac{L_1}{D}\right) \end{gathered}`,
    symbols: [
      { tex: "p_0", key: "siphon_p0", unit: "Pa" },
      { tex: "z", key: "siphon_z", unit: "m" },
      { tex: "p_v", key: "siphon_pv", unit: "Pa" },
      { tex: String.raw`\rho`, key: "siphon_rho", unit: "kg/m³" },
      { tex: "g", key: "siphon_g", unit: "m/s²" },
      { tex: "H", key: "siphon_H", unit: "m" },
      { tex: "v", key: "siphon_v", unit: "m/s" },
      { tex: "f", key: "siphon_f" },
      { tex: "L_1", key: "siphon_L1", unit: "m" },
      { tex: "D", key: "siphon_D", unit: "m" },
    ],
  },
  parts: {
    tex: String.raw`p_0(z) = p_v + \rho\,g\,H`,
    symbols: [
      { tex: "p_0", key: "siphon_p0", unit: "Pa" },
      { tex: "z", key: "siphon_z", unit: "m" },
      { tex: "p_v", key: "siphon_pv", unit: "Pa" },
      { tex: String.raw`\rho`, key: "siphon_rho", unit: "kg/m³" },
      { tex: "g", key: "siphon_g", unit: "m/s²" },
      { tex: "H", key: "siphon_H", unit: "m" },
    ],
  },
  smooth: {
    tex: String.raw`v = \frac{\rho\,g\,h\,D^2}{32\,\eta\,L}`,
    symbols: [
      { tex: "v", key: "siphon_v", unit: "m/s" },
      { tex: String.raw`\rho`, key: "siphon_rho", unit: "kg/m³" },
      { tex: "g", key: "siphon_g", unit: "m/s²" },
      { tex: "h", key: "siphon_h", unit: "m" },
      { tex: "D", key: "siphon_D", unit: "m" },
      { tex: String.raw`\eta`, key: "siphon_eta", unit: "Pa·s" },
      { tex: "L", key: "siphon_L", unit: "m" },
    ],
  },
});
