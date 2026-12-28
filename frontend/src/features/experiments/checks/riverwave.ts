import { exhibitChecks } from "../check-types";
import cases from "./riverwave.json";

const g = { tex: "g", key: "riverwave_g", unit: "m/s²" };
const h1 = { tex: "h_1", key: "riverwave_h1", unit: "m" };
const h2 = { tex: "h_2", key: "riverwave_h2", unit: "m" };
const q = { tex: "q", key: "riverwave_q", unit: "m²/s" };
const hc = { tex: "h_c", key: "riverwave_hc", unit: "m" };
const z = { tex: "z", key: "riverwave_z", unit: "m" };
const u = { tex: "u", key: "riverwave_u", unit: "m/s" };
const Fr = { tex: String.raw`\mathit{Fr}`, key: "riverwave_Fr" };

export const CHECKS = exhibitChecks(cases, {
  eisbach: {
    tex: String.raw`\begin{aligned} h_2 &- h_1 \\ &= \frac{h_1}{2}\left(\sqrt{1 + \frac{8\,u^2}{g\,h_1}} - 3\right) \end{aligned}`,
    symbols: [h2, h1, u, g],
  },
  ratio: {
    tex: String.raw`\frac{h_2}{h_1} = \frac{\sqrt{1 + 8\,\mathit{Fr}^2} - 1}{2}`,
    symbols: [h2, h1, Fr],
  },
  surge: {
    tex: String.raw`c = \sqrt{g\,\frac{h_2\,(h_1 + h_2)}{2\,h_1}}`,
    symbols: [{ tex: "c", key: "riverwave_c", unit: "m/s" }, g, h1, h2],
  },
  lowest: {
    tex: String.raw`h_2 = \frac{h_1}{2}\left(\sqrt{1 + \frac{8\,q^2}{g\,h_1^3}} - 1\right)`,
    symbols: [h2, h1, q, g],
  },
  foot: {
    tex: String.raw`\begin{aligned} h_1 + \frac{q^2}{2\,g\,h_1^2} &= \frac{3}{2}\,h_c + z \\ u &= \frac{q}{h_1} \end{aligned}`,
    symbols: [h1, q, g, hc, z, u],
  },
  power: {
    tex: String.raw`\begin{aligned} P &= \rho\,g\,q\,(E_1 - E_2) \\ E_1 &= \tfrac{3}{2}\,h_c + z \\ E_2 &= H + \frac{q^2}{2\,g\,H^2} \end{aligned}`,
    symbols: [
      { tex: "P", key: "riverwave_P", unit: "W/m" },
      { tex: String.raw`\rho`, key: "riverwave_rho", unit: "kg/m³" },
      g,
      q,
      { tex: "E_1", key: "riverwave_E1", unit: "m" },
      { tex: "E_2", key: "riverwave_E2", unit: "m" },
      hc,
      z,
      { tex: "H", key: "riverwave_H", unit: "m" },
    ],
  },
});
