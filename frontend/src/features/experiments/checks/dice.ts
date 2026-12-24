import { exhibitChecks } from "../check-types";
import cases from "./dice.json";

export const CHECKS = exhibitChecks(cases, {
  a_beats_b: {
    tex: String.raw`P(A > B) = P(A = 4) = \tfrac{4}{6} = \tfrac{2}{3}`,
    symbols: [
      { tex: "P(X > Y)", key: "dice_chance" },
      { tex: "P(X = x)", key: "dice_face" },
    ],
  },
  d_beats_a: {
    tex: String.raw`P(D > A) = P(D = 5) + P(D = 1)\,P(A = 0) = \tfrac{3}{6} + \tfrac{3}{6} \cdot \tfrac{2}{6} = \tfrac{2}{3}`,
    symbols: [
      { tex: "P(X > Y)", key: "dice_chance" },
      { tex: "P(X = x)", key: "dice_face" },
    ],
  },
  c_beats_a: {
    tex: String.raw`P(C > A) = P(C = 6) + P(C = 2)\,P(A = 0) = \tfrac{2}{6} + \tfrac{4}{6} \cdot \tfrac{2}{6} = \tfrac{5}{9}`,
    symbols: [
      { tex: "P(X > Y)", key: "dice_chance" },
      { tex: "P(X = x)", key: "dice_face" },
    ],
  },
  b_against_d: {
    tex: String.raw`P(B > D) = P(D = 1) = \tfrac{3}{6} = \tfrac{1}{2}`,
    symbols: [
      { tex: "P(X > Y)", key: "dice_chance" },
      { tex: "P(X = x)", key: "dice_face" },
    ],
  },
  two_dice: {
    tex: String.raw`P(B_1 + B_2 > A_1 + A_2) = 1 - P(A = 4)^2 = 1 - \tfrac{4}{9} = \tfrac{5}{9}`,
    symbols: [
      { tex: "B_1 + B_2", key: "dice_two_b" },
      { tex: "A_1 + A_2", key: "dice_two_a" },
      { tex: "P(X = x)", key: "dice_face" },
    ],
  },
  seeded_run: {
    tex: String.raw`\hat p = \frac{w}{N}, \quad \sigma_{\hat p} = \sqrt{\frac{p\,(1-p)}{N}}, \quad \lvert \hat p - p \rvert \le 3\,\sigma_{\hat p}`,
    symbols: [
      { tex: String.raw`\hat p`, key: "dice_share" },
      { tex: "w", key: "dice_wins" },
      { tex: "N", key: "dice_games" },
      { tex: "p", key: "dice_p" },
      { tex: String.raw`\sigma_{\hat p}`, key: "dice_error" },
    ],
  },
});
