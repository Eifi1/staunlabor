import { exhibitChecks } from "../check-types";
import cases from "./woodpecker.json";

const SPEED = { tex: "v", key: "woodpecker_v", unit: "m/s" };
const MASS = { tex: "m", key: "woodpecker_m", unit: "kg" };
const WOOD = { tex: "k", key: "woodpecker_k", unit: "N/m" };
const SLOWING = { tex: "a", key: "woodpecker_a", unit: "m/s²" };
const GIVE = { tex: "C", key: "woodpecker_C", unit: "m/N" };
const BRAIN = { tex: "L", key: "woodpecker_L", unit: "m" };
const HUMAN_BRAIN = { tex: "L_H", key: "woodpecker_LH", unit: "m" };
const HUMAN_LIMIT = { tex: "a_H", key: "woodpecker_aH", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  hole: {
    tex: String.raw`d = v\,\sqrt{\frac{m}{k}}`,
    symbols: [{ tex: "d", key: "woodpecker_d", unit: "m" }, SPEED, MASS, WOOD],
  },
  slowing: { tex: String.raw`a = v\,\sqrt{\frac{k}{m}}`, symbols: [SLOWING, SPEED, WOOD, MASS] },
  cushion: {
    tex: String.raw`v' = v\,\sqrt{1 + k\,C}`,
    symbols: [{ tex: "v'", key: "woodpecker_vC", unit: "m/s" }, SPEED, WOOD, GIVE],
  },
  hardest: {
    tex: String.raw`\frac{p}{p_H} = \frac{a\,L}{a_H\,L_H}`,
    symbols: [
      { tex: "p", key: "woodpecker_p", unit: "Pa" },
      { tex: "p_H", key: "woodpecker_pH", unit: "Pa" },
      SLOWING,
      BRAIN,
      HUMAN_LIMIT,
      HUMAN_BRAIN,
    ],
  },
  seventh: {
    tex: String.raw`a_L = a_H\,\frac{L_H}{L}`,
    symbols: [{ tex: "a_L", key: "woodpecker_aL", unit: "m/s²" }, HUMAN_LIMIT, HUMAN_BRAIN, BRAIN],
  },
  same: {
    tex: String.raw`\begin{aligned} v' &= v\,\sqrt{1 + k\,C} \\[4pt] a &= v'\,\sqrt{\frac{k}{(1 + k\,C)\,m}} \\[4pt] &= v\,\sqrt{\frac{k}{m}} \end{aligned}`,
    symbols: [SLOWING, { tex: "v'", key: "woodpecker_vC", unit: "m/s" }, SPEED, WOOD, GIVE, MASS],
  },
});
