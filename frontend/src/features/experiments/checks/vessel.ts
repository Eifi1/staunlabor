import { exhibitChecks } from "../check-types";
import cases from "./vessel.json";
import { G, TIME } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  flow: {
    tex: String.raw`\dot V = \mu\,A_A\,v_A, \qquad v_A = \sqrt{2\,g\,H}`,
    symbols: [
      { tex: String.raw`\dot V`, key: "vessel_flow", unit: "l/min" },
      { tex: String.raw`\mu`, key: "vessel_mu" },
      { tex: "A_A", key: "vessel_hole", unit: "m²" },
      { tex: "v_A", key: "vessel_speed", unit: "m/s" },
      G,
      { tex: "H", key: "vessel_head", unit: "m" },
    ],
  },
  drain_time: {
    tex: String.raw`T = \frac{A}{\mu\,A_A}\,\sqrt{\frac{2H}{g}}`,
    symbols: [
      { tex: "T", key: "vessel_T", unit: "s" },
      { tex: "A", key: "vessel_area", unit: "m²" },
      { tex: String.raw`\mu`, key: "vessel_mu" },
      { tex: "A_A", key: "vessel_hole", unit: "m²" },
      { tex: "H", key: "vessel_head", unit: "m" },
      G,
    ],
  },
  half: {
    tex: String.raw`h(t) = H\left(1 - \frac{t}{T}\right)^2 = \frac{H}{2} \quad\Longleftrightarrow\quad t = \left(1 - \frac{1}{\sqrt{2}}\right) T`,
    symbols: [
      { tex: "h", key: "vessel_depth", unit: "m" },
      { tex: "H", key: "vessel_head", unit: "m" },
      TIME,
      { tex: "T", key: "vessel_T", unit: "s" },
    ],
  },
  farthest: {
    tex: String.raw`D = 2\sqrt{h\,(H - h)}, \qquad h^* = \frac{H}{2}, \qquad D_{\max} = H`,
    symbols: [
      { tex: "D", key: "vessel_D", unit: "m" },
      { tex: "h", key: "vessel_orifice", unit: "m" },
      { tex: "H", key: "vessel_surface", unit: "m" },
    ],
  },
});
