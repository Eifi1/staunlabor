import { exhibitChecks } from "../check-types";
import cases from "./spirograph.json";

const RING = { tex: "R", key: "spirograph_R" };
const WHEEL = { tex: "r", key: "spirograph_r" };
const PETALS = { tex: "p", key: "spirograph_p" };
const ROUNDS = { tex: "u", key: "spirograph_u" };
const SHARED = { tex: String.raw`\operatorname{gcd}`, key: "spirograph_gcd" };
const HOLE = { tex: "d", key: "spirograph_d" };

export const CHECKS = exhibitChecks(cases, {
  eight: {
    tex: String.raw`p = \frac{R}{\operatorname{gcd}(R, r)} = \frac{96}{12}`,
    symbols: [PETALS, RING, WHEEL, SHARED],
  },
  dense: {
    tex: String.raw`p = \frac{R}{\operatorname{gcd}(R, r)} = \frac{105}{1}`,
    symbols: [PETALS, RING, WHEEL, SHARED],
  },
  twice: {
    tex: String.raw`\frac{R}{r} = \frac{105}{30} = \frac{7}{2} = \frac{p}{u}`,
    symbols: [RING, WHEEL, PETALS, ROUNDS],
  },
  own_turns: {
    tex: String.raw`n = p - u = 8 - 5`,
    symbols: [{ tex: "n", key: "spirograph_n" }, PETALS, ROUNDS],
  },
  ellipse: {
    tex: String.raw`e = \frac{2\sqrt{d/r}}{1 + d/r}, \quad \frac{d}{r} = 0.25`,
    symbols: [{ tex: "e", key: "spirograph_e" }, HOLE, WHEEL],
  },
  farthest: {
    tex: String.raw`\frac{a}{R} = \frac{(R - r) + d}{R} = \frac{36 + 42}{96}`,
    symbols: [{ tex: "a", key: "spirograph_a" }, RING, WHEEL, HOLE],
  },
});
