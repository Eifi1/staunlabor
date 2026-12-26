import { exhibitChecks } from "../check-types";
import cases from "./recommender.json";

const LIKENESS = { tex: "w", key: "recommender_w" };
const MINE = { tex: "a", key: "recommender_a" };
const THEIRS = { tex: "b", key: "recommender_b" };
const MY_MEAN = { tex: String.raw`\bar a`, key: "recommender_abar" };
const THEIR_MEAN = { tex: String.raw`\bar b`, key: "recommender_bbar" };
const GUESS = { tex: String.raw`\hat a`, key: "recommender_guess" };
const TURNED = { tex: String.raw`\hat a'`, key: "recommender_turned" };

const CORRELATION = {
  tex: String.raw`w = \frac{\sum (a-\bar a)(b-\bar b)}{\sqrt{\sum (a-\bar a)^2\,\sum (b-\bar b)^2}}`,
  symbols: [LIKENESS, MINE, MY_MEAN, THEIRS, THEIR_MEAN],
};

export const CHECKS = exhibitChecks(cases, {
  ken: {
    tex: String.raw`\hat a = \bar a + \frac{\sum w\,(b-\bar b)}{\sum |w|}`,
    symbols: [GUESS, MY_MEAN, LIKENESS, THEIRS, THEIR_MEAN],
  },
  lee: CORRELATION,
  meg: CORRELATION,
  turned: {
    tex: String.raw`\hat a' = 6 - \hat a`,
    symbols: [TURNED, GUESS],
  },
  strict: {
    tex: String.raw`\hat a' = \hat a - 1`,
    symbols: [TURNED, GUESS],
  },
  shares: {
    tex: String.raw`F = \sqrt{s^2 + \tfrac{1}{12}}`,
    symbols: [
      { tex: "F", key: "recommender_F" },
      { tex: "s", key: "recommender_s" },
    ],
  },
});
