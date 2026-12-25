import { exhibitChecks } from "../check-types";
import cases from "./honeycomb.json";

export const CHECKS = exhibitChecks(cases, {
  hexagons: {
    tex: String.raw`L = 100 \cdot \sqrt[4]{12}\,\sqrt{A} = 100 \cdot 1.861 \cdot 5\ \text{mm}`,
    symbols: [
      { tex: "L", key: "honeycomb_L", unit: "mm" },
      { tex: "A", key: "honeycomb_A", unit: "mm²" },
    ],
  },
  triangles: {
    tex: String.raw`L = 100\,\sqrt{3 \tan(60^\circ)\,A}`,
    symbols: [
      { tex: "L", key: "honeycomb_L", unit: "mm" },
      { tex: "A", key: "honeycomb_A", unit: "mm²" },
    ],
  },
  corner: {
    tex: String.raw`\theta = \arccos\!\left(-\tfrac12\right) = 120^\circ`,
    symbols: [{ tex: String.raw`\theta`, key: "honeycomb_theta", unit: "°" }],
  },
  honey: {
    tex: String.raw`m = \left(\frac{2}{\sqrt[4]{12}} - 1\right) \cdot 8.80\ \text{kg}`,
    symbols: [{ tex: "m", key: "honeycomb_honey", unit: "kg" }],
  },
  tip: {
    tex: String.raw`\alpha = \arccos\!\left(-\tfrac13\right) = 109.47^\circ`,
    symbols: [{ tex: String.raw`\alpha`, key: "honeycomb_alpha", unit: "°" }],
  },
  bottom: {
    tex: String.raw`B = \tfrac{3}{12} \cdot 8\sqrt2\,a^2 - s\,a`,
    symbols: [
      { tex: "B", key: "honeycomb_B", unit: "mm²" },
      { tex: "a", key: "honeycomb_a", unit: "mm" },
      { tex: "s", key: "honeycomb_s", unit: "mm" },
    ],
  },
});
