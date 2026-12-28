import { exhibitChecks } from "../check-types";
import cases from "./rockpaper.json";

const LEAD = { tex: "D", key: "rockpaper_D" };
const ROUNDS = { tex: "n", key: "rockpaper_n" };

export const CHECKS = exhibitChecks(cases, {
  score: {
    tex: String.raw`D = W - L = 198 - 47`,
    symbols: [LEAD, { tex: "W", key: "rockpaper_W" }, { tex: "L", key: "rockpaper_L" }],
  },
  nogain: {
    tex: String.raw`\overline{D} = n \left( \tfrac{1}{3} - \tfrac{1}{3} \right)`,
    symbols: [{ tex: String.raw`\overline{D}`, key: "rockpaper_mean" }, ROUNDS],
  },
  ahead: {
    tex: String.raw`A = \frac{1}{2} \left( 1 - \frac{T_n}{3^n} \right)`,
    symbols: [{ tex: "A", key: "rockpaper_A" }, { tex: "T_n", key: "rockpaper_T" }, ROUNDS],
  },
  luck: {
    tex: String.raw`2\sigma = 2 \sqrt{\tfrac{2}{3}\, n}`,
    symbols: [{ tex: String.raw`\sigma`, key: "rockpaper_sigma" }, ROUNDS],
  },
  known: {
    tex: String.raw`\begin{aligned} g &= p_W - p_L \\ &= \tfrac{4}{6} - \tfrac{1}{6} \end{aligned}`,
    symbols: [
      { tex: "g", key: "rockpaper_g" },
      { tex: "p_W", key: "rockpaper_won" },
      { tex: "p_L", key: "rockpaper_lost" },
    ],
  },
  allhabit: {
    tex: String.raw`\overline{D} = n - \left( 1 + \tfrac{7}{3} \right)`,
    symbols: [{ tex: String.raw`\overline{D}`, key: "rockpaper_mean" }, ROUNDS],
  },
});
