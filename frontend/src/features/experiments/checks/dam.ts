import { exhibitChecks } from "../check-types";
import cases from "./dam.json";

export const CHECKS = exhibitChecks(cases, {
  push: {
    tex: String.raw`F = \tfrac{1}{2}\,\rho g\,h^2`,
    symbols: [
      { tex: "F", key: "dam_F", unit: "N/m" },
      { tex: String.raw`\rho`, key: "dam_rho", unit: "kg/m³" },
      { tex: "g", key: "dam_g", unit: "m/s²" },
      { tex: "h", key: "dam_h", unit: "m" },
    ],
  },
  slope: {
    tex: String.raw`b = h\,\max\!\left(\frac{1}{\sqrt{s - u}},\ \frac{1}{\mu\,(s - u)}\right)`,
    symbols: [
      { tex: "b", key: "dam_b", unit: "m" },
      { tex: "h", key: "dam_h", unit: "m" },
      { tex: "s", key: "dam_s" },
      { tex: "u", key: "dam_u" },
      { tex: String.raw`\mu`, key: "dam_mu" },
    ],
  },
  dixence: {
    tex: String.raw`\begin{gathered} (sH - uh)\,b^2 + sHc\,b \\ = sHc^2 + h^3 \end{gathered}`,
    symbols: [
      { tex: "s", key: "dam_s" },
      { tex: "H", key: "dam_H", unit: "m" },
      { tex: "u", key: "dam_u" },
      { tex: "h", key: "dam_h", unit: "m" },
      { tex: "b", key: "dam_b", unit: "m" },
      { tex: "c", key: "dam_c", unit: "m" },
    ],
  },
  under: {
    tex: String.raw`U = \tfrac{1}{2}\,u\,\rho g\,h\,b`,
    symbols: [
      { tex: "U", key: "dam_U", unit: "N/m" },
      { tex: "u", key: "dam_u" },
      { tex: String.raw`\rho`, key: "dam_rho", unit: "kg/m³" },
      { tex: "g", key: "dam_g", unit: "m/s²" },
      { tex: "h", key: "dam_h", unit: "m" },
      { tex: "b", key: "dam_b", unit: "m" },
    ],
  },
  third: {
    tex: String.raw`b = \frac{h}{\sqrt{s}}`,
    symbols: [
      { tex: "b", key: "dam_b", unit: "m" },
      { tex: "h", key: "dam_h", unit: "m" },
      { tex: "s", key: "dam_s" },
    ],
  },
  tips: {
    tex: String.raw`h = \sqrt[3]{2\,s\,H\,b^2}`,
    symbols: [
      { tex: "h", key: "dam_h", unit: "m" },
      { tex: "s", key: "dam_s" },
      { tex: "H", key: "dam_H", unit: "m" },
      { tex: "b", key: "dam_b", unit: "m" },
    ],
  },
});
