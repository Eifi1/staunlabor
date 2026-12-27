import { exhibitChecks } from "../check-types";
import cases from "./spacefill.json";

const DELTA = { tex: String.raw`\delta`, key: "spacefill_delta", unit: "°" };
const THETA = { tex: String.raw`\theta`, key: "spacefill_theta", unit: "°" };
const SUM = { tex: String.raw`\Sigma`, key: "spacefill_sum", unit: "°" };
const S = { tex: "s", key: "spacefill_s" };
const A = { tex: "A", key: "spacefill_A" };
const V = { tex: "V", key: "spacefill_V" };

export const CHECKS = exhibitChecks(cases, {
  tetrahedra: {
    tex: String.raw`\frac{\delta}{360^\circ} = 1 - \frac{5\,\theta}{360^\circ}`,
    symbols: [DELTA, THETA],
  },
  dodecahedra: {
    tex: String.raw`\begin{aligned}\theta &= 2\arctan\tfrac{1+\sqrt5}{2}\\ \delta &= 360^\circ - 3\,\theta\end{aligned}`,
    symbols: [THETA, DELTA],
  },
  mixed: {
    tex: String.raw`\begin{aligned}\Sigma ={}& 2\arccos\tfrac13\\ &+ 2\arccos\left(-\tfrac13\right)\end{aligned}`,
    symbols: [SUM],
  },
  truncated: {
    tex: String.raw`\begin{aligned}\Sigma ={}& \arccos\left(-\tfrac13\right)\\ &+ 2\arccos\left(-\tfrac{1}{\sqrt3}\right)\end{aligned}`,
    symbols: [SUM],
  },
  rhombic: { tex: String.raw`s = \frac{A}{V^{2/3}} = 3\cdot 2^{5/6}`, symbols: [S, A, V] },
  least: { tex: String.raw`s = \frac{3\,(1 + 2\sqrt3)}{4^{2/3}}`, symbols: [S] },
});
