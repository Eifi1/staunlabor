import { exhibitChecks } from "../check-types";
import cases from "./sofa.json";

const A = { tex: "A", key: "sofa_A", unit: "m²" };
const W = { tex: "w", key: "sofa_w", unit: "m" };
const R = { tex: "r", key: "sofa_r" };
const M = { tex: "m", key: "sofa_m" };
const D = { tex: "d", key: "sofa_d", unit: "m" };
const G = { tex: "G", key: "sofa_G" };

export const CHECKS = exhibitChecks(cases, {
  half: { tex: String.raw`A = \frac{\pi}{2}\,w^2`, symbols: [A, W] },
  family: {
    tex: String.raw`A = \left(\frac{\pi}{2} + 2r - \frac{\pi r^2}{2}\right) w^2`,
    symbols: [A, R, W],
  },
  largest: { tex: String.raw`A = \left(\frac{\pi}{2} + \frac{2}{\pi}\right) w^2`, symbols: [A, W] },
  gerver: { tex: String.raw`A = G\,w^2`, symbols: [A, G, W] },
  stuck: { tex: String.raw`d = \left(\frac{m}{2} - r\right) w`, symbols: [D, M, R, W] },
  narrow: { tex: String.raw`A = G\,w^2`, symbols: [A, G, W] },
});
