import { exhibitChecks } from "../check-types";
import cases from "./chaosgame.json";

const D = { tex: "D", key: "chaosgame_D" };
const F = { tex: "F", key: "chaosgame_F" };
const M = { tex: "M", key: "chaosgame_M" };
const R = { tex: String.raw`r_\mathrm{b}`, key: "chaosgame_r" };
const N = { tex: "N", key: "chaosgame_N" };
const GAP = { tex: "a", key: "chaosgame_a" };

export const CHECKS = exhibitChecks(cases, {
  dimension: { tex: String.raw`D = \frac{\ln 3}{\ln 2}`, symbols: [D] },
  area: { tex: String.raw`F = \left(\tfrac34\right)^5`, symbols: [F] },
  copies: { tex: "M = 3^5", symbols: [M] },
  pentagon: { tex: String.raw`r_\mathrm{b} = \frac{1}{1 + 2\sin\frac{\pi}{2N}}`, symbols: [R, N] },
  hexagon: { tex: String.raw`r_\mathrm{b} = \frac{1}{1 + \sin\frac{\pi}{N}}`, symbols: [R, N] },
  turn: {
    tex: String.raw`\begin{aligned}a &= \tfrac17\sqrt{2^2 + 2\cdot 1 + 1^2}\\ &= \tfrac{1}{\sqrt7}\end{aligned}`,
    symbols: [GAP],
  },
});
