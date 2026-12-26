import { exhibitChecks } from "../check-types";
import cases from "./layerprint.json";

const LIMIT = { tex: String.raw`\alpha_\mathrm{g}`, key: "layerprint_limit" };
const W = { tex: "w", key: "layerprint_w", unit: "mm" };
const H = { tex: "h", key: "layerprint_h", unit: "mm" };
const A = { tex: "A", key: "layerprint_A", unit: "mm²" };
const M = { tex: "m", key: "layerprint_m", unit: "g" };
const RHO = { tex: String.raw`\rho`, key: "layerprint_rho", unit: "g/cm³" };
const R = { tex: "R", key: "layerprint_R", unit: "cm" };
const RI = { tex: String.raw`R_\mathrm{i}`, key: "layerprint_Ri", unit: "cm" };
const L = { tex: "L", key: "layerprint_L", unit: "m" };
const D = { tex: "d", key: "layerprint_d", unit: "mm" };
const S = { tex: "s", key: "layerprint_s", unit: "mm" };
const Z = { tex: "z", key: "layerprint_z", unit: "mm" };
const FILL = { tex: "f", key: "layerprint_f" };

export const CHECKS = exhibitChecks(cases, {
  slope: { tex: String.raw`\tan\alpha_\mathrm{g} = \frac{w}{2h}`, symbols: [LIMIT, W, H] },
  thread: { tex: String.raw`A = h\,(w - h) + \pi\left(\tfrac h2\right)^2`, symbols: [A, W, H] },
  wall: { tex: String.raw`m = \tfrac43\pi\,(R^3 - R_\mathrm{i}^3)\,\rho`, symbols: [M, R, RI, RHO] },
  spool: { tex: String.raw`L = \frac{m}{\rho\,\pi\,(d/2)^2}`, symbols: [L, M, RHO, D] },
  ridge: { tex: String.raw`s = h\,\frac{z}{R}`, symbols: [S, H, Z, { ...R, unit: "mm" }] },
  inside: {
    tex: String.raw`\begin{aligned}m &= f\rho\,\tfrac43\pi R_\mathrm{i}^3\\ &\quad\cdot(1 - \sin^3\alpha_\mathrm{g})\end{aligned}`,
    symbols: [M, FILL, RHO, RI, LIMIT],
  },
});
