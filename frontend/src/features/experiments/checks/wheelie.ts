import { exhibitChecks } from "../check-types";
import cases from "./wheelie.json";

const A = { tex: "a", key: "wheelie_a", unit: "m/s²" };
const G = { tex: "g", key: "wheelie_g", unit: "m/s²" };
const B = { tex: "b", key: "wheelie_b", unit: "m" };
const H = { tex: "h", key: "wheelie_h", unit: "m" };
const L = { tex: "L", key: "wheelie_L", unit: "m" };
const M = { tex: "m", key: "wheelie_m", unit: "kg" };

export const CHECKS = exhibitChecks(cases, {
  liftoff: {
    tex: String.raw`\begin{gathered} a_{\min} = g\,\frac{b}{h} \\ b = 0.75\ \text{m}, \quad h = 0.5\ \text{m} \end{gathered}`,
    symbols: [{ tex: String.raw`a_{\min}`, key: "wheelie_amin", unit: "m/s²" }, G, B, H],
  },
  transfer: {
    tex: String.raw`\begin{gathered} \Delta N = m\,a\,\frac{h}{L} \\ m = 240\ \text{kg}, \quad a = 5\ \text{m/s}^2 \\ h = 0.7\ \text{m}, \quad L = 1.4\ \text{m} \end{gathered}`,
    symbols: [{ tex: String.raw`\Delta N`, key: "wheelie_dN", unit: "N" }, M, A, H, L],
  },
  bicycle: {
    tex: String.raw`\begin{gathered} d_{\max} = g\,\frac{c}{h} = 0.5\,g \\ c = 0.6\ \text{m}, \quad h = 1.2\ \text{m} \end{gathered}`,
    symbols: [
      { tex: String.raw`d_{\max}`, key: "wheelie_dmax", unit: "m/s²" },
      G,
      { tex: "c", key: "wheelie_c", unit: "m" },
      H,
    ],
  },
  sliding: {
    tex: String.raw`\begin{gathered} N_r = m g\left(\frac{L - b}{L} - \mu\,\frac{h}{L}\right) \\ \mu = 0.8, \quad b = h = 0.7\ \text{m} \\ L = 1.4\ \text{m}, \quad m = 240\ \text{kg} \end{gathered}`,
    symbols: [{ tex: "N_r", key: "wheelie_Nr", unit: "N" }, { tex: String.raw`\mu`, key: "wheelie_mu" }, M, G, B, H, L],
  },
  power: {
    tex: String.raw`\begin{gathered} P_{\min} = m\,v\,a_{\min} = m\,v\,g\,\frac{b}{h} \\ v = 50\ \text{km/h}, \quad b = h \end{gathered}`,
    symbols: [
      { tex: String.raw`P_{\min}`, key: "wheelie_P", unit: "W" },
      { tex: "v", key: "wheelie_v", unit: "m/s" },
      { tex: String.raw`a_{\min}`, key: "wheelie_amin", unit: "m/s²" },
      M,
      G,
      B,
      H,
    ],
  },
  turning: {
    tex: String.raw`\begin{gathered} \tfrac12\,(k^2 + r^2)\,\omega^2 \\ {} = a\,b - g\,(r - h) \\ r^2 = b^2 + h^2 \\ k = 0.5\ \text{m}, \quad a = 11\ \text{m/s}^2 \\ b = h = 0.7\ \text{m} \end{gathered}`,
    symbols: [
      { tex: String.raw`\omega`, key: "wheelie_omega", unit: "rad/s" },
      { tex: "k", key: "wheelie_k", unit: "m" },
      { tex: "r", key: "wheelie_r", unit: "m" },
      A,
      G,
      B,
      H,
    ],
  },
});
