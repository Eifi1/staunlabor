import { exhibitChecks } from "../check-types";
import cases from "./girder.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  centre: {
    tex: String.raw`\delta_C = \frac{F L^3}{48\,E I}, \qquad I = \frac{b\,h^3}{12}`,
    symbols: [
      { tex: String.raw`\delta_C`, key: "girder_delta", unit: "mm" },
      { tex: "F", key: "girder_F", unit: "N" },
      { tex: "L", key: "girder_L", unit: "m" },
      { tex: "E", key: "girder_E", unit: "Pa" },
      { tex: "I", key: "girder_I", unit: "m⁴" },
      { tex: "b, h", key: "girder_bh", unit: "m" },
    ],
  },
  on_edge: {
    tex: String.raw`\delta_C = \frac{F L^3}{48\,E I}, \qquad I = \frac{h\,b^3}{12}`,
    symbols: [
      { tex: String.raw`\delta_C`, key: "girder_delta", unit: "mm" },
      { tex: "F", key: "girder_F", unit: "N" },
      { tex: "L", key: "girder_L", unit: "m" },
      { tex: "E", key: "girder_E", unit: "Pa" },
      { tex: "I", key: "girder_I", unit: "m⁴" },
      { tex: "b, h", key: "girder_bh", unit: "m" },
    ],
  },
  off_centre: {
    tex: String.raw`\delta_\text{max} = \frac{F\,a\,(L^2 - a^2)^{3/2}}{9\sqrt{3}\,L\,E I}, \qquad a = \tfrac{L}{4}`,
    symbols: [
      { tex: String.raw`\delta_\text{max}`, key: "girder_deltamax", unit: "mm" },
      { tex: "a", key: "girder_a", unit: "m" },
      { tex: "F", key: "girder_F", unit: "N" },
      { tex: "L", key: "girder_L", unit: "m" },
      { tex: "E", key: "girder_E", unit: "Pa" },
      { tex: "I", key: "girder_I", unit: "m⁴" },
    ],
  },
  own_weight: {
    tex: String.raw`\delta_C = \frac{5\,q L^4}{384\,E I}, \qquad q = \rho\,g\,b\,h`,
    symbols: [
      { tex: String.raw`\delta_C`, key: "girder_delta", unit: "mm" },
      { tex: "q", key: "girder_q", unit: "N/m" },
      { tex: "L", key: "girder_L", unit: "m" },
      { tex: "E", key: "girder_E", unit: "Pa" },
      { tex: "I", key: "girder_I", unit: "m⁴" },
      { tex: String.raw`\rho`, key: "girder_rho", unit: "kg/m³" },
      G,
      { tex: "b, h", key: "girder_bh", unit: "m" },
    ],
  },
  rupture: {
    tex: String.raw`\sigma = \frac{3 F L}{2\,b\,d^2} \quad\Rightarrow\quad F = \frac{2\,\sigma\,b\,d^2}{3 L}`,
    symbols: [
      { tex: String.raw`\sigma`, key: "girder_sigma", unit: "Pa" },
      { tex: "F", key: "girder_Fbreak", unit: "N" },
      { tex: "L", key: "girder_L", unit: "m" },
      { tex: "b, d", key: "girder_bd", unit: "m" },
    ],
  },
  galileo: {
    tex: String.raw`\frac{T}{X} = \frac{b}{h}`,
    symbols: [
      { tex: "T, X", key: "girder_TX", unit: "N" },
      { tex: "b, h", key: "girder_bh", unit: "m" },
    ],
  },
});
